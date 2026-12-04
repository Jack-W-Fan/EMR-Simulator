import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { PatientChart } from './PatientChart';
import * as apiModule from '../api';
import { ApiError } from '../api';
import * as authModule from '../hooks/useAuth';
import type { FullPatient } from '../types';

const patient: FullPatient = {
  id: 1,
  user_id: 1,
  name: 'Alice',
  dob: null,
  age: 30,
  sex: 'F',
  mr: 'MR001',
  cc: 'chest pain',
  appt: null,
  sched: null,
  status: 'waiting',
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
  vi.spyOn(authModule, 'useAuth').mockReturnValue({
    user: { email: 'a@b.c', displayName: 'Dr', role: 'admin' },
    loading: false,
    logout: vi.fn().mockResolvedValue(undefined),
  } as unknown as ReturnType<typeof authModule.useAuth>);
});

describe('PatientChart access gate (audit #4)', () => {
  it('shows the password prompt when the server returns 401 (locked)', async () => {
    vi.spyOn(apiModule, 'api').mockRejectedValue(new ApiError(401, 'locked'));
    render(<PatientChart mr="MR001" onBack={vi.fn()} />);
    expect(await screen.findByText('Enter Patient Password')).toBeInTheDocument();
  });

  it('renders the chart when the patient is unlocked', async () => {
    vi.spyOn(apiModule, 'api').mockImplementation(async (path: string) => {
      if (path === '/api/patients/MR001') return patient;
      return {};
    });
    render(<PatientChart mr="MR001" onBack={vi.fn()} />);
    expect(await screen.findByText('Encounter Notes')).toBeInTheDocument();
  });
});
