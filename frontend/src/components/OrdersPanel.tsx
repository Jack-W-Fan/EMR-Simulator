import { useState } from 'react';
import { api } from '../api';
import { ORDER_NAME_OPTIONS, orderCategory } from '../lib/catalog';
import type { FullPatient, Order } from '../types';
import { EmptyState, Field, StatusSelect, useAlert, useConfirm, type StatusOption } from './ui';

const ORDER_TYPE_BADGE: Record<string, { badge: string; dot: string }> = {
  labs: { badge: 'complete', dot: 'dot-complete' },
  imaging: { badge: 'ready', dot: 'dot-ready' },
};

const ORDER_STATUS: StatusOption[] = [
  { value: 'Pending', label: 'Pending', badge: 'waiting', dot: 'dot-waiting' },
  { value: 'In Progress', label: 'In Progress', badge: 'ready', dot: 'dot-ready' },
  { value: 'Complete', label: 'Complete', badge: 'complete', dot: 'dot-complete' },
  { value: 'Cancelled', label: 'Cancelled', badge: 'cancelled', dot: 'dot-cancelled' },
];

const TYPE_OPTIONS = ['all', 'labs', 'imaging', 'procedures', 'studies', 'other'];

function typeBadge(type: string) {
  const t = (type || '').toLowerCase();
  const b = ORDER_TYPE_BADGE[t] || { badge: 'waiting', dot: 'dot-waiting' };
  return { label: t ? t.charAt(0).toUpperCase() + t.slice(1) : '—', ...b };
}

export function OrdersPanel({ patient }: { patient: FullPatient }) {
  const alerts = useAlert('Error');
  const conf = useConfirm('Remove Order');
  const mr = patient.mr;
  const [orders, setOrders] = useState<Order[]>(patient.orders || []);
  const [filter, setFilter] = useState('all');

  const [type, setType] = useState('labs');
  const [name, setName] = useState('');
  const [nameCustom, setNameCustom] = useState('');
  const [priority, setPriority] = useState('Routine');
  const [orderDate, setOrderDate] = useState('');
  const [status, setStatus] = useState('Pending');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const filtered = filter === 'all' ? orders : orders.filter((o) => o.type === filter);
  const typeCategories = ORDER_NAME_OPTIONS[type] || {};
  const isCustom = name === 'other';

  const add = async () => {
    let finalName = name;
    let category: string | null = null;
    if (name === 'other') {
      finalName = nameCustom;
      if (!finalName) {
        setError('Please enter a custom order name.');
        return;
      }
    } else if (name) {
      category = orderCategory(type, name);
    } else {
      return;
    }
    setBusy(true);
    setError('');
    try {
      await api(`/api/patients/${encodeURIComponent(mr)}/orders`, {
        method: 'POST',
        body: {
          type,
          category,
          name: finalName,
          priority,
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
          type,
          category,
          name: finalName,
          priority,
          order_date: orderDate || null,
          status,
          ordered_by: '',
          notes,
          result: null,
          is_shared: 0,
          result_unlocked: 0,
        },
      ]);
      setName('');
      setNameCustom('');
      setPriority('Routine');
      setOrderDate('');
      setStatus('Pending');
      setNotes('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error placing order');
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
        <i className="ti ti-clipboard-plus" /> Orders
      </h2>
      <div className="info-card-body" style={{ padding: 0 }}>
        <div style={{ padding: '10px 14px', borderBottom: '1px solid var(--border)' }}>
          <label>Filter by type: </label>
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            {TYPE_OPTIONS.map((t) => (
              <option key={t} value={t}>
                {t.charAt(0).toUpperCase() + t.slice(1)}
              </option>
            ))}
          </select>
        </div>
        {filtered.length ? (
          <table className="med-table">
            <thead>
              <tr>
                <th>Type</th>
                <th>Category</th>
                <th>Name</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Order Date</th>
                <th style={{ width: 50 }}></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((o) => {
                const b = typeBadge(o.type);
                return (
                  <tr key={o.id}>
                    <td>
                      <span className={`badge ${b.badge}`}>
                        <span className={`badge-dot ${b.dot}`} />
                        {b.label}
                      </span>
                    </td>
                    <td>{o.category || '—'}</td>
                    <td className="row-primary">{o.name}</td>
                    <td>{o.priority || '—'}</td>
                    <td>
                      <StatusSelect value={o.status} options={ORDER_STATUS} onChange={(s) => changeStatus(o.id, s)} />
                    </td>
                    <td>{o.order_date || '—'}</td>
                    <td>
                      <button className="remove-btn" title="Remove" onClick={() => remove(o.id)}>
                        <i className="ti ti-x" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <EmptyState icon="ti-clipboard-plus" text="No orders on file" />
        )}
      </div>
      <div className="info-card-body" style={{ borderTop: '1px solid var(--border)' }}>
        <div className="lab-form">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <Field label="Order Type">
              <select value={type} onChange={(e) => { setType(e.target.value); setName(''); }}>
                {TYPE_OPTIONS.filter((t) => t !== 'all').map((t) => (
                  <option key={t} value={t}>
                    {t.charAt(0).toUpperCase() + t.slice(1)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Order Name">
              <select value={name} onChange={(e) => setName(e.target.value)}>
                <option value="">Select...</option>
                {Object.entries(typeCategories).map(([cat, items]) => (
                  <optgroup key={cat} label={cat}>
                    {items.map((it) => (
                      <option key={it} value={it}>
                        {it}
                      </option>
                    ))}
                  </optgroup>
                ))}
                <option value="other">Other (custom)</option>
              </select>
            </Field>
            {isCustom && (
              <Field label="Custom Name">
                <input value={nameCustom} onChange={(e) => setNameCustom(e.target.value)} placeholder="Enter custom order name" />
              </Field>
            )}
            <Field label="Priority">
              <select value={priority} onChange={(e) => setPriority(e.target.value)}>
                <option value="Routine">Routine</option>
                <option value="Urgent">Urgent</option>
                <option value="Stat">Stat</option>
              </select>
            </Field>
            <Field label="Order Date">
              <input type="date" value={orderDate} onChange={(e) => setOrderDate(e.target.value)} />
            </Field>
            <Field label="Status">
              <select value={status} onChange={(e) => setStatus(e.target.value)}>
                <option value="Pending">Pending</option>
                <option value="In Progress">In Progress</option>
                <option value="Complete">Complete</option>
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
              <i className="ti ti-plus" /> Add Order
            </button>
          </div>
        </div>
      </div>
      {alerts.modal}
      {conf.modal}
    </div>
  );
}
