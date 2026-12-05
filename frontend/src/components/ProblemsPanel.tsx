import { useState } from 'react';
import { api } from '../api';
import { PROBLEM_CATEGORIES, problemCategory } from '../lib/catalog';
import type { FullPatient, Problem } from '../types';
import { EmptyState, StatusSelect, useAlert, useConfirm, usePrompt, type StatusOption } from './ui';

const PROBLEM_STATUS: StatusOption[] = [
  { value: 'active', label: 'Active', badge: 'ready', dot: 'dot-ready' },
  { value: 'inactive', label: 'Inactive', badge: 'cancelled', dot: 'dot-cancelled' },
  { value: 'in the past', label: 'In the Past', badge: 'waiting', dot: 'dot-waiting' },
];

export function ProblemsPanel({ patient }: { patient: FullPatient }) {
  const alerts = useAlert('Error');
  const conf = useConfirm('Clear Problems');
  const prompts = usePrompt('Annotation');
  const mr = patient.mr;
  const [problems, setProblems] = useState<Problem[]>(patient.problems || []);
  const [selected, setSelected] = useState('');
  const [custom, setCustom] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const addedNames = problems.map((p) => p.name);
  const isOther = selected === 'other';

  const add = async () => {
    const name = isOther ? custom : selected;
    if (!name) {
      setError('Please select a problem.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await api(`/api/patients/${encodeURIComponent(mr)}/problems`, {
        method: 'POST',
        body: { name, category: problemCategory(name), status: 'active' },
      });
      setProblems((prev) => [
        ...prev,
        { id: Date.now(), patient_mr: mr, user_id: 0, name, category: problemCategory(name), status: 'active' },
      ]);
      setSelected('');
      setCustom('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error adding problem');
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id: number) => {
    try {
      await api(`/api/patients/${encodeURIComponent(mr)}/problems/${id}`, { method: 'DELETE' });
      setProblems((prev) => prev.filter((p) => p.id !== id));
    } catch (e) {
      alerts.show(e instanceof Error ? e.message : 'Error removing problem');
    }
  };

  const changeStatus = async (id: number, status: string) => {
    let annotation = '';
    if (status === 'inactive' || status === 'in the past') {
      annotation = (await prompts.prompt('Enter annotation (when/why this is inactive/in the past):')) || '';
    }
    try {
      await api(`/api/patients/${encodeURIComponent(mr)}/problems/${id}/status`, {
        method: 'PUT',
        body: { status, annotation },
      });
      setProblems((prev) => prev.map((p) => (p.id === id ? { ...p, status, annotation } : p)));
    } catch (e) {
      alerts.show(e instanceof Error ? e.message : 'Error updating status');
    }
  };

  const clearAll = async () => {
    if (!problems.length || !(await conf.confirm('Clear all problems from this patient?'))) return;
    try {
      await api(`/api/patients/${encodeURIComponent(mr)}/problems`, { method: 'DELETE' });
      setProblems([]);
    } catch (e) {
      alerts.show(e instanceof Error ? e.message : 'Error clearing problems');
    }
  };

  return (
    <div className="info-card">
      <h2 className="info-card-header">
        <i className="ti ti-list-check" /> Problem List
      </h2>
      <div className="info-card-body">
        <div className="problem-add-row">
          <div className="field">
            <label>Select Problem</label>
            <select value={selected} onChange={(e) => setSelected(e.target.value)}>
              <option value="">— Choose a problem —</option>
              {Object.entries(PROBLEM_CATEGORIES).map(([cat, items]) => (
                <optgroup key={cat} label={cat}>
                  {items.map((item) => (
                    <option key={item} value={item} disabled={addedNames.includes(item)}>
                      {item}
                    </option>
                  ))}
                </optgroup>
              ))}
              <option value="other">Other (specify below)</option>
            </select>
          </div>
          <button className="btn btn-blue" onClick={add} disabled={busy}>
            <i className="ti ti-plus" /> Add Problem
          </button>
        </div>
        {isOther && (
          <div className="field" style={{ marginBottom: 16 }}>
            <label>Custom Problem Name</label>
            <input value={custom} onChange={(e) => setCustom(e.target.value)} placeholder="Enter custom problem name" />
          </div>
        )}
        {error && <div className="status-message" style={{ color: 'var(--red-text)' }}>{error}</div>}
        {problems.length ? (
          <table className="med-table">
            <thead>
              <tr>
                <th>Problem</th>
                <th>Category</th>
                <th>Status</th>
                <th>Annotation</th>
                <th style={{ width: 60 }}>Remove</th>
              </tr>
            </thead>
            <tbody>
              {problems.map((p) => (
                <tr key={p.id}>
                  <td className="row-primary">{p.name}</td>
                  <td>{p.category || '—'}</td>
                  <td>
                    <StatusSelect value={p.status} options={PROBLEM_STATUS} onChange={(s) => changeStatus(p.id, s)} />
                  </td>
                  <td>{p.annotation || '—'}</td>
                  <td>
                    <button className="remove-btn" title="Remove" onClick={() => remove(p.id)}>
                      <i className="ti ti-x" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <EmptyState icon="ti-list-check" text="No problems on file — select from dropdown above" />
        )}
      </div>
      <div style={{ padding: '12px 14px', borderTop: '1px solid var(--border)', display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
        <button className="btn btn-outline" onClick={clearAll}>
          Clear All
        </button>
      </div>
      {alerts.modal}
      {conf.modal}
      {prompts.modal}
    </div>
  );
}
