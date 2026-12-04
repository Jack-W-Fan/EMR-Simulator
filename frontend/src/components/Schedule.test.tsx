import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Schedule } from './Schedule';
import * as apiModule from '../api';
import * as authModule from '../hooks/useAuth';
import type { Patient } from '../types';

const makePatient = (over: Partial<Patient>): Patient => ({
  id: 1,
  user_id: 1,
  name: 'X',
  dob: null,
  age: null,
  sex: null,
  mr: 'MR',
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
  ...over,
});

const PATIENTS: Patient[] = [
  makePatient({ id: 1, mr: 'MR001', name: 'Alice', cc: 'headache' }),
  makePatient({ id: 2, mr: 'MR002', name: 'Bob', cc: null }), // null cc (audit #7)
  makePatient({ id: 3, mr: 'MR003', name: 'Charlie', cc: 'fever' }),
];

beforeEach(() => {
  vi.restoreAllMocks();
  vi.spyOn(authModule, 'useAuth').mockReturnValue({
    user: { email: 'a@b.c', displayName: 'Admin', role: 'admin' },
    loading: false,
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
    saveProfile: vi.fn(),
  } as unknown as ReturnType<typeof authModule.useAuth>);
  vi.spyOn(apiModule, 'api').mockImplementation((async (path: string) => {
    if (path === '/api/patients') return PATIENTS;
    if (path === '/api/patients/access-status-all') return {};
    return {};
  }) as unknown as typeof apiModule.api);
});

describe('Schedule', () => {
  it('renders every patient, including one with a null chief complaint', async () => {
    render(<Schedule onSelect={vi.fn()} />);
    expect(await screen.findByText('Alice')).toBeInTheDocument();
    expect(screen.getByText('Bob')).toBeInTheDocument();
    expect(screen.getByText('Charlie')).toBeInTheDocument();
  });

  it('selects the correct patient after filtering (audit #1)', async () => {
    const onSelect = vi.fn();
    render(<Schedule onSelect={onSelect} />);
    await screen.findByText('Charlie');

    // Filter down to Charlie only (by MR number — unambiguous).
    const search = screen.getByPlaceholderText(/Search by name/i);
    await userEvent.type(search, 'MR003');

    expect(screen.getByText('Charlie')).toBeInTheDocument();
    expect(screen.queryByText('Alice')).not.toBeInTheDocument();
    expect(screen.queryByText('Bob')).not.toBeInTheDocument();

    // Clicking the filtered row must select Charlie (MR003), not the first
    // patient in the unfiltered list (the old index-based bug).
    await userEvent.click(screen.getByText('Charlie'));
    expect(onSelect).toHaveBeenCalledWith('MR003');
  });
});
