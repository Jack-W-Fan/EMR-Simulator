const express = require('express');
const { getDb, dbGet, dbAll, dbRun } = require('../../database');
const { requireAuth } = require('../../middleware/auth');
const { calculateAge } = require('./shared');

let genAI = null;
try {
  const { GoogleGenAI } = require('@google/genai');
  genAI = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
} catch (e) {
  console.warn('GEMINI_API_KEY not set. AI interview feature will be unavailable.');
}

// Test hook: swap in a fake GoogleGenAI client.
function __setGenAI(client) {
  genAI = client;
}

const router = express.Router();

// AI patient interview endpoint
router.post('/:mr/interview', requireAuth, async (req, res) => {
  const mr = req.params.mr;
  const userId = req.session.userId;

  if (!genAI || !process.env.GEMINI_API_KEY) {
    return res.status(500).json({ error: 'GEMINI_API_KEY not configured. Get a free key at https://aistudio.google.com/apikey' });
  }

  // Get patient data
  getDb();
  const patient = dbGet('SELECT * FROM patients WHERE mr = ? AND (user_id = ? OR is_shared = 1)', [mr, userId]);
  if (!patient) {
    return res.status(404).json({ error: 'Patient not found' });
  }

  // Get current encounter physician note (most recent)
  const currentNote = dbGet(
    'SELECT * FROM physician_notes WHERE patient_mr = ? AND (user_id = ? OR is_shared = 1) ORDER BY id DESC LIMIT 1',
    [mr, userId]
  );
  if (!currentNote) {
    return res.status(400).json({ error: 'No case data found. Generate a case first.' });
  }

  // Get medications
  const meds = dbAll('SELECT name FROM medications WHERE patient_mr = ? AND (user_id = ? OR is_shared = 1)', [mr, userId]);
  const medList = meds.map(m => m.name).join(', ');

  // Get problems for medical history
  const problems = dbAll('SELECT name FROM problems WHERE patient_mr = ? AND (user_id = ? OR is_shared = 1)', [mr, userId]);
  const problemList = problems.map(p => p.name).join(', ');

  // Get social history and family history from current encounter note
  const socialHistory = currentNote.social_history || '';
  const familyHistory = currentNote.family_history || '';
  const ros = currentNote.review_of_systems || '';
  const physicalExam = currentNote.physical_exam || '';

  // Build system prompt
  const systemPrompt = `You are playing the role of a patient in a clinical interview. The user is a medical student interviewing you.

RULES:
1. Answer in first person as the patient — not as a doctor. Use natural, patient-like language.
2. Reveal information ONLY when directly asked. Do not volunteer details unprompted.
3. Keep responses short — 2-4 sentences max.
4. If asked something broad, give only a brief initial answer. Let the student dig deeper.
5. Stay in character at all times. Never break the roleplay.
6. Do not use medical terminology — speak like a regular person.

PATIENT PROFILE (this is your information):
- Name: ${patient.name}
- Age: ${calculateAge(patient.dob) || 'N/A'}
- Chief complaint: ${currentNote.chief_complaint || ''}
- HPI details: ${currentNote.history_present_illness || ''}
- Medical history: ${problemList || 'None'}
- Medications: ${medList || 'None'}
- Social history: ${socialHistory}
- Family history: ${familyHistory}
- Review of systems: ${ros}
- Physical exam findings: ${physicalExam}

Remember: reveal information ONLY when asked. Be natural and conversational.`;

  const { message, chatHistory } = req.body;
  if (!message) {
    return res.status(400).json({ error: 'Message is required.' });
  }

  const contents = [
    ...(chatHistory || []).map(msg => ({
      role: msg.role === 'user' ? 'user' : 'model',
      parts: [{ text: msg.content }]
    })),
    { role: 'user', parts: [{ text: message }] }
  ];

  try {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    let fullReply = '';
    let chunkCount = 0;
    const stream = await genAI.models.generateContentStream({
      model: process.env.GEMINI_MODEL || 'gemini-3.5-flash',
      contents,
      config: {
        systemInstruction: systemPrompt,
        temperature: 0.8,
        maxOutputTokens: 512,
      },
    });

    for await (const chunk of stream) {
      chunkCount++;
      const text = chunk?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      if (text) {
        fullReply += text;
        res.write(`data: ${JSON.stringify({ delta: text })}\n\n`);
      }
    }
    console.log(`Streaming chunks: ${chunkCount}, total text length: ${fullReply.length}`);

    res.write(`data: ${JSON.stringify({ done: true, reply: fullReply })}\n\n`);
    res.end();
  } catch (err) {
    res.write(`data: ${JSON.stringify({ error: err.message || 'AI service error' })}\n\n`);
    res.end();
    console.error('Gemini API error:', err?.status, err?.message, err?.details);
  }
});

// Save interview chat history for a patient
router.post('/:mr/interview-history', requireAuth, (req, res) => {
  getDb();
  const { mr } = req.params;
  const { chatHistory } = req.body;
  const userId = req.session.userId;

  if (!chatHistory || !Array.isArray(chatHistory)) {
    return res.status(400).json({ error: 'Invalid chat history' });
  }

  // Check if record exists
  const existing = dbGet('SELECT id FROM interview_history WHERE patient_mr = ? AND user_id = ?', [mr, userId]);

  if (existing) {
    dbRun('UPDATE interview_history SET chat_data = ?, updated_at = datetime(\'now\') WHERE patient_mr = ? AND user_id = ?', [JSON.stringify(chatHistory), mr, userId]);
  } else {
    dbRun('INSERT INTO interview_history (patient_mr, user_id, chat_data, updated_at) VALUES (?, ?, ?, datetime(\'now\'))', [mr, userId, JSON.stringify(chatHistory)]);
  }

  res.json({ success: true });
});

// Load interview chat history for a patient
router.get('/:mr/interview-history', requireAuth, (req, res) => {
  getDb();
  const { mr } = req.params;
  const userId = req.session.userId;

  const record = dbGet('SELECT chat_data FROM interview_history WHERE patient_mr = ? AND user_id = ?', [mr, userId]);

  if (record) {
    res.json({ chatHistory: JSON.parse(record.chat_data) });
  } else {
    res.json({ chatHistory: [] });
  }
});

router.__setGenAI = __setGenAI;
module.exports = router;
