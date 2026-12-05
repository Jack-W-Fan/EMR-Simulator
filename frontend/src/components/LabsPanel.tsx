import { useState } from 'react';
import { api } from '../api';
import { useAuth } from '../hooks/useAuth';
import { ORDER_CATEGORIES } from '../lib/catalog';
import type { FullPatient, Order } from '../types';
import { EmptyState, Field, StatusSelect, useAlert, useConfirm, type StatusOption } from './ui';

const LAB_STATUS: StatusOption[] = [
  { value: 'Completed', label: 'Completed', badge: 'complete', dot: 'dot-complete' },
  { value: 'Pending', label: 'Pending', badge: 'waiting', dot: 'dot-waiting' },
  { value: 'In Progress', label: 'In Progress', badge: 'ready', dot: 'dot-ready' },
  { value: 'Cancelled', label: 'Cancelled', badge: 'cancelled', dot: 'dot-cancelled' },
];

export function LabsPanel({ patient }: { patient: FullPatient }) {
  const alerts = useAlert('Error');
  const conf = useConfirm('Remove Order');
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const mr = patient.mr;
  const [orders, setOrders] = useState<Order[]>(patient.orders || []);
  const labs = orders.filter((o) => o.type === 'labs');

  const [testName, setTestName] = useState('');
  const [orderDate, setOrderDate] = useState('');
  const [result, setResult] = useState('');
  const [status, setStatus] = useState('Completed');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const add = async () => {
    const name = testName.trim();
    if (!name) {
      setError('Select a test name.');
      return;
    }
    // Derive category from the selected test.
    let category: string | null = null;
    for (const [cat, items] of Object.entries(ORDER_CATEGORIES)) {
      if (items.includes(name)) {
        category = cat;
        break;
      }
    }
    setBusy(true);
    setError('');
    try {
      await api(`/api/patients/${encodeURIComponent(mr)}/orders`, {
        method: 'POST',
        body: {
          type: 'labs',
          category,
          name,
          result,
          priority: 'Routine',
          order_date: orderDate || null,
          status,
          notes,
        },
      });
      setOrders((prev) => [
        ...prev,
        {
          id: Date.now(),
          patient_mr: mr,
          user_id: 0,
          type: 'labs',
          category,
          name,
          priority: 'Routine',
          order_date: orderDate || null,
          status,
          ordered_by: '',
          notes,
          result,
          is_shared: 0,
          result_unlocked: 0,
        },
      ]);
      setTestName('');
      setOrderDate('');
      setResult('');
      setStatus('Completed');
      setNotes('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error saving lab');
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id: number) => {
    if (!(await conf.confirm('Remove this order?'))) return;
    try {
      await api(`/api/patients/${encodeURIComponent(mr)}/orders/${id}`, { method: 'DELETE' });
      setOrders((prev) => prev.filter((o) => o.id !== id));
    } catch (e) {
      alerts.show(e instanceof Error ? e.message : 'Error removing order');
    }
  };

  const changeStatus = async (id: number, s: string) => {
    try {
      await api(`/api/patients/${encodeURIComponent(mr)}/orders/${id}/status`, {
        method: 'PUT',
        body: { status: s },
      });
      setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, status: s } : o)));
    } catch (e) {
      alerts.show(e instanceof Error ? e.message : 'Error updating status');
    }
  };

  return (
    <div className="info-card">
      <h2 className="info-card-header">
        <i className="ti ti-flask" /> Lab Results
      </h2>
      <div className="info-card-body" style={{ padding: 0 }}>
        {labs.length ? (
          <table className="med-table">
            <thead>
              <tr>
                <th>Test Name</th>
                <th>Category</th>
                <th>Result</th>
                <th>Status</th>
                <th>Order Date</th>
                {isAdmin && <th style={{ width: 50 }}></th>}
              </tr>
            </thead>
            <tbody>
              {labs.map((l) => (
                <tr key={l.id}>
                  <td className="row-primary">{l.name}</td>
                  <td>{l.category || '—'}</td>
                  <td>{l.result || '—'}</td>
                  <td>
                    {isAdmin ? (
                      <StatusSelect value={l.status} options={LAB_STATUS} onChange={(s) => changeStatus(l.id, s)} />
                    ) : (
                      l.status || 'Pending'
                    )}
                  </td>
                  <td>{l.order_date || '—'}</td>
                  {isAdmin && (
                    <td>
                      <button className="remove-btn" title="Remove" onClick={() => remove(l.id)}>
                        <i className="ti ti-x" />
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <EmptyState icon="ti-flask" text="No lab results on file" />
        )}
      </div>
      {isAdmin && (
        <div className="info-card-body" style={{ borderTop: '1px solid var(--border)' }}>
          <div className="lab-form">
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <Field label="Test Name">
                <select value={testName} onChange={(e) => setTestName(e.target.value)}>
                  <option value="">Select...</option>
                  {Object.entries(ORDER_CATEGORIES).map(([cat, tests]) => (
                    <optgroup key={cat} label={cat}>
                      {tests.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </Field>
              <Field label="Order Date">
                <input type="date" value={orderDate} onChange={(e) => setOrderDate(e.target.value)} />
              </Field>
              <Field label="Result">
                <input value={result} onChange={(e) => setResult(e.target.value)} placeholder="e.g. Normal" />
              </Field>
              <Field label="Status">
                <select value={status} onChange={(e) => setStatus(e.target.value)}>
                  <option value="Completed">Completed</option>
                  <option value="Pending">Pending</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </Field>
            </div>
            <Field label="Notes">
              <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Additional notes..." />
            </Field>
            {error && <div className="status-message" style={{ color: 'var(--red-text)' }}>{error}</div>}
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 8 }}>
              <button className="btn btn-green" onClick={add} disabled={busy}>
                <i className="ti ti-plus" /> Add Lab Result
              </button>
            </div>
          </div>
        </div>
      )}
      {alerts.modal}
      {conf.modal}
    </div>
  );
}
