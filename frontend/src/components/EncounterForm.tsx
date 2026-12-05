import { useState, type FormEvent } from 'react';
import { api } from '../api';
import { useNoteDraft, type NoteDraft } from '../hooks/useNoteDraft';
import type { FullPatient, PhysicianNote } from '../types';
import { stripHtml } from '../lib/esc';
import { Field, Modal, useAlert, useConfirm } from './ui';

interface FieldDef {
  key: string;
  label: string;
  placeholder: string;
}

const BASE_FIELDS: FieldDef[] = [
  { key: 'chief_complaint', label: 'Chief Complaint', placeholder: 'Reason for visit…' },
  { key: 'history_present_illness', label: 'History of Present Illness', placeholder: 'Detailed history of current illness…' },
  { key: 'past_medical_history', label: 'Past Medical History', placeholder: 'Previous medical conditions…' },
  { key: 'phq2_screening', label: 'PHQ-2 Screening for Depression', placeholder: 'PHQ-2 depression screening responses…' },
  { key: 'surgical_history', label: 'Surgical History', placeholder: 'Previous surgeries…' },
  { key: 'hospitalizations', label: 'Hospitalizations', placeholder: 'Previous hospital admissions…' },
  { key: 'health_maintenance', label: 'Health Maintenance/Immunizations', placeholder: 'Preventive care, vaccinations…' },
  { key: 'advanced_directive', label: 'Advanced Directive', placeholder: 'Healthcare power of attorney, living will…' },
  { key: 'family_history', label: 'Family History', placeholder: 'Family medical history…' },
  { key: 'social_history', label: 'Social History', placeholder: 'Social determinants, habits…' },
  { key: 'review_of_systems', label: 'Review of Systems', placeholder: 'Systematic review of body systems…' },
  { key: 'physical_exam', label: 'Physical Exam', placeholder: 'Examination findings…' },
  { key: 'assessment', label: 'Assessment', placeholder: 'Diagnosis or clinical impression…' },
  { key: 'differential_diagnosis', label: 'Differential Diagnosis', placeholder: 'Differential diagnoses…' },
  { key: 'plan', label: 'Plan', placeholder: 'Treatment plan, follow-up, referrals…' },
];

const GYN_FIELD: FieldDef = {
  key: 'gynecological_obstetric_history',
  label: 'Gynecological & Obstetric History',
  placeholder: 'Gynecological and obstetric history…',
};

// Field list for a patient — the gyn-ob field is inserted for female patients.
function fieldsFor(sex: string | null): FieldDef[] {
  const list = BASE_FIELDS.slice();
  if (sex === 'F') {
    const idx = list.findIndex((f) => f.key === 'health_maintenance');
    list.splice(idx, 0, GYN_FIELD);
  }
  return list;
}

function buildNote(form: NoteDraft, sex: string | null) {
  const out: Record<string, string> = {};
  for (const f of fieldsFor(sex)) out[f.key] = form[f.key] || '';
  return out;
}

function emptyForm(): NoteDraft {
  return {};
}

export function EncounterForm({ patient }: { patient: FullPatient }) {
  const mr = patient.mr;
  const [notes, setNotes] = useState<PhysicianNote[]>(patient.physicianNotes || []);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<NoteDraft>(emptyForm());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [draftNotice, setDraftNotice] = useState(false);
  const alerts = useAlert('Error Deleting');
  const conf = useConfirm('Delete Note');

  const { draft, setField, clear } = useNoteDraft(mr);
  const fieldDefs = fieldsFor(patient.sex);

  const openNew = () => {
    setEditingId(null);
    setForm({ ...draft });
    setDraftNotice(Object.keys(draft).length > 0);
    setError('');
    setShowForm(true);
  };

  const openEdit = (note: PhysicianNote) => {
    setEditingId(note.id);
    const f: NoteDraft = {};
    for (const fd of fieldDefs) f[fd.key] = (note as unknown as Record<string, unknown>)[fd.key] as string || '';
    setForm(f);
    setDraftNotice(false);
    setError('');
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm());
  };

  const onChange = (key: string, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    // Autosave only new-note drafts (audit #5: don't let a draft shadow an edit).
    if (editingId === null) setField(key, value);
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    const body = buildNote(form, patient.sex);
    // audit #10: the empty-check now includes PHQ-2, gyn-ob and advanced directive.
    if (Object.values(body).every((v) => !v || !v.trim())) {
      setError('Please enter at least one field.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      if (editingId === null) {
        await api(`/api/patients/${encodeURIComponent(mr)}/physician-notes`, {
          method: 'POST',
          body,
        });
      } else {
        await api(`/api/patients/${encodeURIComponent(mr)}/physician-notes/${editingId}`, {
          method: 'PUT',
          body,
        });
      }
      clear(); // audit #13: remove the stored draft on successful save
      const fresh = await api<FullPatient>(`/api/patients/${encodeURIComponent(mr)}`);
      setNotes(fresh.physicianNotes || []);
      setShowForm(false);
      setForm(emptyForm());
      setEditingId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error saving note');
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id: number) => {
    if (!(await conf.confirm('Delete this note?'))) return;
    try {
      await api(`/api/patients/${encodeURIComponent(mr)}/physician-notes/${id}`, { method: 'DELETE' });
      setNotes((prev) => prev.filter((n) => n.id !== id));
    } catch (err) {
      alerts.show(err instanceof Error ? err.message : 'Error deleting note');
    }
  };

  if (showForm) {
    return (
      <>
      <Modal
        open
        title={editingId === null ? 'New Encounter Note' : 'Edit Encounter Note'}
        onClose={closeForm}
      >
        <form className="note-form" onSubmit={save}>
          {draftNotice && (
            <div className="status-message" style={{ color: 'var(--blue-mid)' }}>
              A draft note has been restored from auto-save.
            </div>
          )}
          {fieldDefs.map((fd) => (
            <Field key={fd.key} label={fd.label}>
              <textarea
                rows={3}
                placeholder={fd.placeholder}
                value={form[fd.key] || ''}
                onChange={(e) => onChange(fd.key, e.target.value)}
              />
            </Field>
          ))}
          {error && <div className="status-message" style={{ color: 'var(--red-text)' }}>{error}</div>}
          <div className="modal-actions">
            <button type="button" className="btn btn-outline" onClick={closeForm}>
              Cancel
            </button>
            <button type="submit" className="btn btn-blue" disabled={busy}>
              {busy ? 'Saving…' : 'Save Note'}
            </button>
          </div>
        </form>
      </Modal>
      {alerts.modal}
      {conf.modal}
      </>
    );
  }

  return (
    <>
    <div className="info-card">
      <h2 className="info-card-header">
        <i className="ti ti-notes" /> Physician Note
      </h2>
      <div className="info-card-body">
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginBottom: 12 }}>
          {editingId === null && (
            <button className="btn btn-green" onClick={openNew}>
              <i className="ti ti-plus" /> Add Note
            </button>
          )}
        </div>
        {notes.length === 0 ? (
          <div className="empty-state">
            <i className="ti ti-notes" />
            No notes on file
          </div>
        ) : (
        <div className="note-list">
          {notes.map((n) => (
            <div key={n.id} className="note-card">
              <div className="note-header">
                <div className="note-title">{stripHtml(n.chief_complaint) || 'No Chief Complaint'}</div>
                <div className="note-meta">
                  {n.created_by}
                  {n.created_at ? ` • ${new Date(n.created_at).toLocaleString()}` : ''}
                  {n.edited_at ? ` (edited ${new Date(n.edited_at).toLocaleString()})` : ''}
                </div>
                <div className="note-actions">
                  <button className="btn btn-outline" onClick={() => openEdit(n)}>Edit</button>
                  <button className="btn btn-danger-outline" onClick={() => remove(n.id)}>
                    Delete
                  </button>
                </div>
              </div>
              <div className="note-body">
                {renderNoteBody(n, patient.sex)}
              </div>
            </div>
          ))}
        </div>
      )}
      </div>
    </div>
    {alerts.modal}
    {conf.modal}
    </>
  );
}

function renderNoteBody(n: PhysicianNote, sex: string | null) {
  const parts: { label: string; value?: string | null }[] = [
    { label: 'History of Present Illness', value: n.history_present_illness },
    { label: 'Past Medical History', value: n.past_medical_history },
    { label: 'PHQ-2 Screening', value: n.phq2_screening },
    { label: 'Surgical History', value: n.surgical_history },
    { label: 'Hospitalizations', value: n.hospitalizations },
    ...(sex === 'F' ? [{ label: 'Gynecological & Obstetric History', value: n.gynecological_obstetric_history }] : []),
    { label: 'Health Maintenance', value: n.health_maintenance },
    { label: 'Advanced Directive', value: n.advanced_directive },
    { label: 'Family History', value: n.family_history },
    { label: 'Social History', value: n.social_history },
    { label: 'Review of Systems', value: n.review_of_systems },
    { label: 'Physical Exam', value: n.physical_exam },
    { label: 'Assessment', value: n.assessment },
    { label: 'Differential Diagnosis', value: n.differential_diagnosis },
    { label: 'Plan', value: n.plan },
  ];
  return (
    <>
      {parts.map(
        (p) =>
          p.value &&
          stripHtml(p.value) && (
            <div key={p.label} style={{ marginBottom: 4 }}>
              <strong>{p.label}:</strong> {stripHtml(p.value)}
            </div>
          ),
      )}
    </>
  );
}
