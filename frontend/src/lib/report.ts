// DOCX report generation — a port of main's `buildReportContent` /
// `generateReport` / `submitAddendum` (public/emr.js on the `main` branch).
//
// Main loaded docx + FileSaver from CDNs; here they are npm packages so Vite
// bundles them. Note bodies are plain text in the SPA (textarea inputs), but
// we still run each value through a DOMParser pass so HTML stored by older
// flows (rich-text notes, <br>, <ul>/<ol>, <strong>/<em>) is preserved.
import {
  AlignmentType,
  Document,
  LevelFormat,
  Packer,
  Paragraph,
  TextRun,
} from 'docx';
import { saveAs } from 'file-saver';
import type { FullPatient } from '../types';

const FONT = 'Helvetica';

export interface NumberingConfig {
  reference: string;
  levels: {
    level: number;
    format: (typeof LevelFormat)[keyof typeof LevelFormat];
    text: string;
    alignment: (typeof AlignmentType)[keyof typeof AlignmentType];
  }[];
}

export interface ReportContent {
  paragraphs: Paragraph[];
  numberingConfigs: NumberingConfig[];
}

function formatVisitType(type: string | null | undefined): string {
  if (!type) return '—';
  return type
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

export function buildReportContent(p: FullPatient): ReportContent {
  const paragraphs: Paragraph[] = [];
  const numberingConfigs: NumberingConfig[] = [];
  let olCounter = 0;

  function addSimpleLine(label: string, value: string | null | undefined) {
    if (!value) return;
    paragraphs.push(
      new Paragraph({
        spacing: { after: 80 },
        children: [
          new TextRun({ text: label + ': ', size: 20, font: FONT }),
          new TextRun({ text: value, size: 20, font: FONT }),
        ],
      }),
    );
  }

  function addLabelLine(label: string) {
    paragraphs.push(
      new Paragraph({
        spacing: { before: 120, after: 80 },
        children: [new TextRun({ text: label + ':', bold: true, size: 22, font: FONT })],
      }),
    );
  }

  function addIndentedLine(text: string | null | undefined) {
    if (!text) return;
    paragraphs.push(
      new Paragraph({
        spacing: { after: 60 },
        indent: { left: 240 },
        children: [new TextRun({ text, size: 20, font: FONT })],
      }),
    );
  }

  function stripHtml(html: string | null | undefined): string {
    if (!html) return '';
    const tmp = document.createElement('div');
    tmp.innerHTML = html;
    return tmp.textContent || tmp.innerText || '';
  }

  interface Run {
    text?: string;
    type?: 'break';
  }

  function parseInlineRuns(node: Node, inheritBold: boolean, inheritItalic: boolean): Run[] {
    const runs: Run[] = [];
    node.childNodes.forEach((child) => {
      if (child.nodeType === 3) {
        const text = child.textContent;
        if (text) {
          const opts: { text: string; size: number; font: string; bold?: boolean; italics?: boolean } = {
            text,
            size: 20,
            font: FONT,
          };
          if (inheritBold) opts.bold = true;
          if (inheritItalic) opts.italics = true;
          runs.push({ ...opts });
        }
      } else if (child.nodeType === 1) {
        const el = child as Element;
        const tag = el.tagName.toLowerCase();
        const isBold = inheritBold || tag === 'strong' || tag === 'b';
        const isItalic = inheritItalic || tag === 'em' || tag === 'i';
        if (tag === 'br') {
          runs.push({ type: 'break' });
        } else {
          parseInlineRuns(el, isBold, isItalic).forEach((r) => runs.push(r));
        }
      }
    });
    return runs;
  }

  function addValueLine(html: string | null | undefined) {
    if (!html) return;
    // Plain-text notes (textarea) need explicit <br> so DOMParser keeps the
    // line structure; rich-text HTML already has its own breaks.
    const source = html.includes('<') ? html : html.replace(/\n/g, '<br>');
    addRichContent(source);
  }

  function addRichContent(html: string) {
    if (!html) return;
    const clean = stripHtml(html);
    if (!clean.trim()) return;

    const olRef = 'ol-list-' + olCounter++;
    numberingConfigs.push({
      reference: olRef,
      levels: [
        {
          level: 0,
          format: LevelFormat.DECIMAL,
          text: '%1.',
          alignment: AlignmentType.LEFT,
        },
      ],
    });

    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');
    const body = doc.body;

    function processList(listEl: Element, level: number) {
      const isBullet = listEl.tagName.toLowerCase() === 'ul';
      Array.from(listEl.children).forEach((child) => {
        if (child.tagName.toLowerCase() !== 'li') return;
        const runs: TextRun[] = [];
        child.childNodes.forEach((cn) => {
          if (cn.nodeType === 3) {
            const t = cn.textContent;
            if (t) runs.push(new TextRun({ text: t, size: 20, font: FONT }));
          } else if (cn.nodeType === 1) {
            const el = cn as Element;
            const t = el.tagName.toLowerCase();
            if (t !== 'ul' && t !== 'ol') {
              const isBold = t === 'strong' || t === 'b';
              const isItalic = t === 'em' || t === 'i';
              parseInlineRuns(el, isBold, isItalic).forEach((r) => {
                if (r.type === 'break') return;
                runs.push(new TextRun({ text: r.text || '', size: 20, font: FONT, bold: isBold || undefined, italics: isItalic || undefined }));
              });
            }
          }
        });
        if (runs.length) {
          const pOpts: Record<string, unknown> = {
            spacing: { after: 60 },
            indent: { left: 360 * (level + 1) },
            children: runs,
          };
          if (isBullet) {
            pOpts.bullet = { level };
          } else {
            pOpts.numbering = { reference: olRef, level };
          }
          paragraphs.push(new Paragraph(pOpts));
        }
        child.querySelectorAll(':scope > ul, :scope > ol').forEach((sub) => {
          processList(sub, level + 1);
        });
      });
    }

    function processNode(node: Node) {
      node.childNodes.forEach((child) => {
        if (child.nodeType === 3) {
          const text = child.textContent;
          if (text && text.trim()) {
            paragraphs.push(
              new Paragraph({
                spacing: { after: 80 },
                children: [new TextRun({ text: text.trim(), size: 20, font: FONT })],
              }),
            );
          }
        } else if (child.nodeType === 1) {
          const el = child as Element;
          const tag = el.tagName.toLowerCase();
          if (tag === 'p' || tag === 'div') {
            const parsed = parseInlineRuns(el, false, false);
            let currentRuns: TextRun[] = [];
            parsed.forEach((run) => {
              if (run.type === 'break') {
                if (currentRuns.length) {
                  paragraphs.push(new Paragraph({ spacing: { after: 80 }, children: currentRuns }));
                  currentRuns = [];
                }
              } else {
                currentRuns.push(
                  new TextRun({
                    text: run.text || '',
                    size: 20,
                    font: FONT,
                    bold: (run as { bold?: boolean }).bold || undefined,
                    italics: (run as { italics?: boolean }).italics || undefined,
                  }),
                );
              }
            });
            if (currentRuns.length) {
              paragraphs.push(new Paragraph({ spacing: { after: 80 }, children: currentRuns }));
            }
          } else if (tag === 'ul' || tag === 'ol') {
            processList(el, 0);
          } else if (tag === 'blockquote') {
            const runs = parseInlineRuns(el, false, false);
            if (runs.length) {
              paragraphs.push(
                new Paragraph({
                  spacing: { after: 60 },
                  indent: { left: 480 },
                  children: runs
                    .filter((r) => r.type !== 'break')
                    .map(
                      (r) =>
                        new TextRun({
                          text: r.text || '',
                          size: 20,
                          font: FONT,
                          bold: (r as { bold?: boolean }).bold || undefined,
                          italics: (r as { italics?: boolean }).italics || undefined,
                        }),
                    ),
                }),
              );
            }
          } else if (tag === 'br') {
            paragraphs.push(
              new Paragraph({
                spacing: { after: 80 },
                children: [new TextRun({ text: '', size: 20, font: FONT })],
              }),
            );
          } else {
            processNode(el);
          }
        }
      });
    }

    processNode(body);
  }

  // ── Title: bold 18pt ──
  paragraphs.push(
    new Paragraph({
      spacing: { after: 240 },
      children: [new TextRun({ text: 'Physician Note Report', bold: true, size: 36, font: FONT })],
    }),
  );

  // ── Section Header: bold 14pt ──
  paragraphs.push(
    new Paragraph({
      spacing: { before: 200, after: 120 },
      children: [new TextRun({ text: 'Patient Information', bold: true, size: 28, font: FONT })],
    }),
  );

  addSimpleLine('Name', p.name);
  addSimpleLine('MR Number', p.mr);
  addSimpleLine('DOB', p.dob);
  addSimpleLine('Sex', p.sex === 'M' ? 'Male' : p.sex === 'F' ? 'Female' : 'Other');
  addSimpleLine('Phone', p.phone);
  addSimpleLine('Insurance', p.ins);

  const latestNote = (p.physicianNotes && p.physicianNotes[0]) || null;

  if (latestNote) {
    paragraphs.push(
      new Paragraph({
        spacing: { before: 240, after: 120 },
        children: [new TextRun({ text: 'Physician Note', bold: true, size: 28, font: FONT })],
      }),
    );

    addSimpleLine('Date', latestNote.visit_date || latestNote.created_at);
    addSimpleLine('Visit Type', formatVisitType(latestNote.visit_type));
    addSimpleLine('Signed by', latestNote.created_by);
    if (latestNote.edited_at) {
      paragraphs.push(
        new Paragraph({
          spacing: { after: 120 },
          children: [
            new TextRun({ text: 'This note was edited on ', bold: true, size: 20, font: FONT, italics: true, color: 'C00000' }),
            new TextRun({ text: latestNote.edited_at, size: 20, font: FONT, italics: true, color: 'C00000' }),
          ],
        }),
      );
    }

    addLabelLine('Chief Complaint'); addValueLine(latestNote.chief_complaint);
    addLabelLine('History of Present Illness'); addValueLine(latestNote.history_present_illness);
    addLabelLine('Past Medical History'); addValueLine(latestNote.past_medical_history);
    addLabelLine('PHQ-2 Screening for Depression'); addValueLine(latestNote.phq2_screening);
    addLabelLine('Surgical History'); addValueLine(latestNote.surgical_history);
    addLabelLine('Hospitalizations'); addValueLine(latestNote.hospitalizations);
    if (p.sex === 'F' && latestNote.gynecological_obstetric_history) {
      addLabelLine('Gynecological & Obstetric History'); addValueLine(latestNote.gynecological_obstetric_history);
    }

    paragraphs.push(
      new Paragraph({
        spacing: { before: 240, after: 120 },
        children: [new TextRun({ text: 'Medications', bold: true, size: 24, font: FONT })],
      }),
    );

    if (p.medications && p.medications.length > 0) {
      p.medications.forEach((med) => {
        const typeLabel =
          med.type === 'prescribed'
            ? 'New Prescription'
            : med.type === 'otc'
              ? 'Over the Counter'
              : med.type === 'supplement'
                ? 'Supplement'
                : 'Existing Prescription';
        paragraphs.push(
          new Paragraph({
            spacing: { before: 100, after: 60 },
            children: [new TextRun({ text: typeLabel + ': ' + med.name, bold: true, size: 20, font: FONT })],
          }),
        );
        if (med.dose) addIndentedLine('Dose: ' + med.dose);
        if (med.freq) addIndentedLine('Frequency: ' + med.freq);
        if (med.route) addIndentedLine('Route: ' + med.route);
        if (med.start) addIndentedLine('Start Date: ' + med.start);
        if (med.prescriber) addIndentedLine('Prescriber: ' + med.prescriber);
      });
    } else {
      addLabelLine('Medications'); addValueLine('No medications on file');
    }

    paragraphs.push(
      new Paragraph({
        spacing: { before: 240, after: 120 },
        children: [new TextRun({ text: 'Allergies', bold: true, size: 24, font: FONT })],
      }),
    );

    if (p.allergies && p.allergies.length > 0) {
      p.allergies.forEach((allergy) => {
        const allergyType = allergy.type ? allergy.type.charAt(0).toUpperCase() + allergy.type.slice(1) : 'Unknown';
        paragraphs.push(
          new Paragraph({
            spacing: { before: 100, after: 60 },
            children: [new TextRun({ text: allergy.allergen + ' (' + allergyType + ')', bold: true, size: 20, font: FONT })],
          }),
        );
        if (allergy.reaction) addIndentedLine('Reaction: ' + allergy.reaction);
        if (allergy.first_encounter) addIndentedLine('First Encountered: ' + allergy.first_encounter);
      });
    } else {
      addValueLine('No allergies on file');
    }

    addLabelLine('Health Maintenance/Immunizations'); addValueLine(latestNote.health_maintenance);
    addLabelLine('Advanced Directive'); addValueLine(latestNote.advanced_directive);
    addLabelLine('Family History'); addValueLine(latestNote.family_history);
    addLabelLine('Social History'); addValueLine(latestNote.social_history);
    addLabelLine('Review of Systems'); addValueLine(latestNote.review_of_systems);

    // ── Vital Signs subsection under Physical Exam ──
    addLabelLine('Physical Exam');
    paragraphs.push(
      new Paragraph({
        spacing: { before: 120, after: 80 },
        children: [new TextRun({ text: 'Vital Signs', bold: true, size: 20, font: FONT })],
      }),
    );
    addSimpleLine('Temperature', p.temp);
    addSimpleLine('Blood Pressure', p.bp);
    addSimpleLine('Pulse Rate', p.hr ? p.hr + ' bpm' : null);
    addSimpleLine('Respiratory Rate', p.resp_rate ? p.resp_rate + ' breaths/min' : null);
    addSimpleLine('O2 Saturation', p.o2_sat ? p.o2_sat + '%' : null);
    addSimpleLine('Height', p.height);
    addSimpleLine('Weight', p.wt);
    addSimpleLine('BMI', p.bmi);
    addValueLine(latestNote.physical_exam);

    addLabelLine('Assessment'); addValueLine(latestNote.assessment);
    addLabelLine('Differential Diagnosis'); addValueLine(latestNote.differential_diagnosis);
    addLabelLine('Plan'); addValueLine(latestNote.plan);
  } else {
    addLabelLine('Physician Note'); addValueLine('No physician notes on file for this patient.');
  }

  return { paragraphs, numberingConfigs };
}

function signedByParagraph(signedBy: string): Paragraph {
  return new Paragraph({
    children: [new TextRun({ text: `Signed by: ${signedBy}`, italics: true, size: 20, font: FONT })],
  });
}

export async function generateReportDocx(p: FullPatient, signedBy: string): Promise<void> {
  const { paragraphs, numberingConfigs } = buildReportContent(p);

  paragraphs.push(new Paragraph({ spacing: { before: 300 }, children: [] }));
  paragraphs.push(signedByParagraph(signedBy));

  const doc = new Document({
    numbering: {
      config: numberingConfigs.map((c) => ({
        reference: c.reference,
        levels: c.levels,
      })),
    },
    sections: [{ children: paragraphs }],
  });

  const blob = await Packer.toBlob(doc);
  const fileName = `${p.name.replace(/\s+/g, '_')}_Physician_Note_${new Date().toISOString().split('T')[0]}.docx`;
  saveAs(blob, fileName);
}

export async function generateAddendumDocx(
  p: FullPatient,
  addendum: string,
  signedBy: string,
): Promise<void> {
  const { paragraphs, numberingConfigs } = buildReportContent(p);

  // Addendum section — bold 14pt header, normal 10pt body, matching main.
  paragraphs.push(new Paragraph({ spacing: { before: 200 }, children: [] }));
  paragraphs.push(
    new Paragraph({
      spacing: { before: 160, after: 100 },
      children: [new TextRun({ text: 'Addendum', bold: true, size: 28, font: FONT })],
    }),
  );
  const timestamp = new Date().toLocaleString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
  paragraphs.push(
    new Paragraph({
      spacing: { after: 140 },
      children: [
        new TextRun({ text: 'Date: ', bold: true, size: 20, font: FONT }),
        new TextRun({ text: timestamp, size: 20, font: FONT }),
      ],
    }),
  );
  paragraphs.push(
    new Paragraph({
      spacing: { after: 140 },
      children: [new TextRun({ text: addendum, size: 20, font: FONT })],
    }),
  );
  paragraphs.push(new Paragraph({ spacing: { before: 200 }, children: [] }));
  paragraphs.push(signedByParagraph(signedBy));

  const doc = new Document({
    numbering: {
      config: numberingConfigs.map((c) => ({ reference: c.reference, levels: c.levels })),
    },
    sections: [{ children: paragraphs }],
  });

  const blob = await Packer.toBlob(doc);
  const fileName = `${p.name.replace(/\s+/g, '_')}_Addendum_${new Date().toISOString().split('T')[0]}.docx`;
  saveAs(blob, fileName);
}