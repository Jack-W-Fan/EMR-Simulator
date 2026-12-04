import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EncounterForm } from './EncounterForm';
import * as apiModule from '../api';
import type { FullPatient } from '../types';

const patient: FullPatient = {
  id: 1,
  user_id: 1,
  name: 'Alice',
  dob: null,
  age: 30,
  sex: 'F',
  mr: 'MR001',
  cc: null,
  appt: null,
  sched: null,
  status: null,
  phone: null,
  ins: null,
  allergy: null,
  bp: null,
  hr: null,
  temp: null,
  wt: null,
  resp_rate: null,
  o2_sat: null,
  height: null,
  bmi: null,
  is_shared: 0,
  profile_pic: null,
  medications: [],
  orders: [],
  problems: [],
  consultations: [],
  studies: [],
  physicianNotes: [],
  nursingNotes: [],
  imaging: [],
  allergies: [],
};

beforeEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

describe('EncounterForm', () => {
  it('autosaves a new-note draft to localStorage', async () => {
    vi.spyOn(apiModule, 'api').mockResolvedValue({});
    render(<EncounterForm patient={patient} />);
    await userEvent.click(screen.getByText('+ New Note'));

    const cc = screen.getByPlaceholderText(/Reason for visit/i);
    await userEvent.type(cc, 'chest pain');

    await waitFor(() => {
      expect(JSON.parse(localStorage.getItem('emr_note_draft_MR001') || '{}')).toMatchObject({
        chief_complaint: 'chest pain',
      });
    });
  });

  it('rejects an empty note without calling the API', async () => {
    const apiSpy = vi.spyOn(apiModule, 'api').mockResolvedValue({});
    render(<EncounterForm patient={patient} />);
    await userEvent.click(screen.getByText('+ New Note'));
    await userEvent.click(screen.getByText('Save Note'));

    expect(await screen.findByText('Please enter at least one field.')).toBeInTheDocument();
    expect(apiSpy).not.toHaveBeenCalled();
  });

  it('accepts a note with only the PHQ-2 field filled (audit #10)', async () => {
    const apiSpy = vi.spyOn(apiModule, 'api').mockImplementation(async (path: string) => {
      if (path.endsWith('/physician-notes')) return {};
      return patient; // the post-save refetch
    });
    render(<EncounterForm patient={patient} />);
    await userEvent.click(screen.getByText('+ New Note'));

    const phq = screen.getByPlaceholderText(/PHQ-2/i);
    await userEvent.type(phq, '2');
    await userEvent.click(screen.getByText('Save Note'));

    await waitFor(() => {
      expect(apiSpy).toHaveBeenCalledWith(
        expect.stringContaining('/physician-notes'),
        expect.objectContaining({ method: 'POST' }),
      );
    });
  });
});
