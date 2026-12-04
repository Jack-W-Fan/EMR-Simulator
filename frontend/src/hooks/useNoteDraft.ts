import { useCallback, useEffect, useRef, useState } from 'react';

// Autosaved encounter-form draft, keyed per patient (audit #13/#5).
// Fixes the old global `emr_note_draft_history` key that wiped drafts for all
// patients and used a wrong key on restore.
const draftKey = (mr: string) => `emr_note_draft_${mr}`;

export type NoteDraft = Record<string, string>;

export interface NoteDraftState {
  draft: NoteDraft;
  setField: (field: string, value: string) => void;
  // Remove the stored draft (call after a successful save).
  clear: () => void;
  // True once the stored draft has been read from localStorage.
  hydrated: boolean;
}

export function useNoteDraft(mr: string | null): NoteDraftState {
  const [draft, setDraft] = useState<NoteDraft>({});
  const [hydrated, setHydrated] = useState(false);
  const hydratedRef = useRef(false);

  // Read the stored draft (guarded JSON.parse — audit #20) when the patient
  // changes.
  useEffect(() => {
    let stored: NoteDraft = {};
    if (mr) {
      try {
        const raw = localStorage.getItem(draftKey(mr));
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object') stored = parsed;
        }
      } catch {
        stored = {}; // corrupt stored draft — start clean
      }
    }
    setDraft(stored);
    hydratedRef.current = true;
    setHydrated(true);
  }, [mr]);

  const setField = useCallback((field: string, value: string) => {
    setDraft((prev) => ({ ...prev, [field]: value }));
  }, []);

  // Persist on change (skip the very first pass before hydration).
  useEffect(() => {
    if (!mr || !hydratedRef.current) return;
    try {
      if (Object.keys(draft).length === 0) {
        localStorage.removeItem(draftKey(mr));
      } else {
        localStorage.setItem(draftKey(mr), JSON.stringify(draft));
      }
    } catch {
      /* storage full / unavailable — non-fatal */
    }
  }, [draft, mr]);

  const clear = useCallback(() => {
    setDraft({});
    if (mr) {
      try {
        localStorage.removeItem(draftKey(mr));
      } catch {
        /* ignore */
      }
    }
  }, [mr]);

  return { draft, setField, clear, hydrated };
}
