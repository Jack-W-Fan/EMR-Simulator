import { useEffect, useState, type ReactNode } from 'react';

// Small shared UI primitives used across the EMR views.

export function Modal({
  open,
  title,
  onClose,
  children,
  wide = false,
}: {
  open: boolean;
  title: ReactNode;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  // Escape-to-close for every modal sharing this component.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="modal-overlay open" role="dialog" aria-modal="true" onClick={onClose}>
      <div
        className={wide ? 'modal wide' : 'modal'}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h3>{title}</h3>
          <button type="button" className="modal-close" aria-label="Close" onClick={onClose}>
            <i className="ti ti-x" aria-hidden="true" />
          </button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}

// ── Dialog primitives ──────────────────────────────────────────────────────
// One mechanism for every in-app message: AlertModal (notice + OK),
// ConfirmModal (Cancel + OK; ×/Escape/overlay resolve false). The hooks own
// the state and hand back the modal JSX + an imperative opener, so the app
// uses zero native window.alert/confirm/prompt popups.

export function AlertModal({ title, message, onClose }: { title: string; message: string; onClose: () => void }) {
  return (
    <Modal open title={title} onClose={onClose}>
      <p className="dialog-message">{message}</p>
      <div className="modal-actions">
        <button className="btn btn-blue" onClick={onClose} autoFocus>OK</button>
      </div>
    </Modal>
  );
}

export function ConfirmModal({
  title,
  message,
  onClose,
  okLabel = 'OK',
  cancelLabel = 'Cancel',
}: {
  title: string;
  message: string;
  onClose: (ok: boolean) => void;
  okLabel?: string;
  cancelLabel?: string;
}) {
  return (
    <Modal open title={title} onClose={() => onClose(false)}>
      <p className="dialog-message">{message}</p>
      <div className="modal-actions">
        <button className="btn btn-outline" onClick={() => onClose(false)}>{cancelLabel}</button>
        <button className="btn btn-blue" onClick={() => onClose(true)} autoFocus>{okLabel}</button>
      </div>
    </Modal>
  );
}

/** Notice dialog: const { show, modal } = useAlert(); show('msg'); render {modal}. */
export function useAlert(title = 'Notice') {
  const [message, setMessage] = useState<string | null>(null);
  const modal = message !== null ? (
    <AlertModal title={title} message={message} onClose={() => setMessage(null)} />
  ) : null;
  return { show: setMessage, modal };
}

/** Promise-based confirm(): const { confirm, modal } = useConfirm();
 *  if (await confirm('Sure?')) ... Cancel/×/Escape resolve false. */
export function useConfirm(title = 'Please confirm') {
  const [pending, setPending] = useState<{ message: string; resolve: (v: boolean) => void } | null>(null);
  const confirm = (message: string) =>
    new Promise<boolean>((resolve) => setPending({ message, resolve }));
  const close = (ok: boolean) => {
    pending?.resolve(ok);
    setPending(null);
  };
  const modal = pending ? <ConfirmModal title={title} message={pending.message} onClose={close} /> : null;
  return { confirm, modal };
}

/** Promise-based prompt(): resolves the typed text on OK/Enter, null on Cancel/×/Escape. */
export function usePrompt(title = 'Input') {
  const [pending, setPending] = useState<{ message: string; initial: string; resolve: (v: string | null) => void } | null>(null);
  const prompt = (message: string, initial = '') =>
    new Promise<string | null>((resolve) => setPending({ message, initial, resolve }));
  const close = (value: string | null) => {
    pending?.resolve(value);
    setPending(null);
  };
  const modal = pending ? (
    <PromptDialog
      title={title}
      message={pending.message}
      initial={pending.initial}
      close={close}
    />
  ) : null;
  return { prompt, modal };
}

function PromptDialog({
  title,
  message,
  initial,
  close,
}: {
  title: string;
  message: string;
  initial: string;
  close: (value: string | null) => void;
}) {
  const [value, setValue] = useState(initial);
  return (
    <Modal open title={title} onClose={() => close(null)}>
      <p className="dialog-message">{message}</p>
      <input
        className="dialog-input"
        type="text"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        autoFocus
        onKeyDown={(e) => {
          if (e.key === 'Enter') close(value);
        }}
      />
      <div className="modal-actions">
        <button className="btn btn-outline" onClick={() => close(null)}>Cancel</button>
        <button className="btn btn-blue" onClick={() => close(value)}>OK</button>
      </div>
    </Modal>
  );
}

export function EmptyState({ icon, text }: { icon: string; text: string }) {
  return (
    <div className="empty-state">
      <i className={`ti ${icon}`} aria-hidden="true" />
      <div>{text}</div>
    </div>
  );
}

export function InfoCard({
  title,
  icon,
  action,
  children,
  bodyClassName,
}: {
  title: string;
  icon: string;
  action?: ReactNode;
  children: ReactNode;
  bodyClassName?: string;
}) {
  return (
    <div className="info-card">
      <h2 className="info-card-header">
        <i className={`ti ${icon}`} aria-hidden="true" /> {title}
        {action}
      </h2>
      <div className={bodyClassName ? `info-card-body ${bodyClassName}` : 'info-card-body'}>{children}</div>
    </div>
  );
}

export function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="field">
      <label>{label}</label>
      {children}
    </div>
  );
}

export interface StatusStyle {
  label: string;
  badge: string;
  dot: string;
}

const STATUS: Record<string, StatusStyle> = {
  waiting: { label: 'Waiting', badge: 'waiting', dot: 'dot-waiting' },
  ready: { label: 'Ready', badge: 'ready', dot: 'dot-ready' },
  complete: { label: 'Complete', badge: 'complete', dot: 'dot-complete' },
  cancelled: { label: 'Cancelled', badge: 'cancelled', dot: 'dot-cancelled' },
};

export function statusStyle(status: string | null | undefined): StatusStyle {
  return (status && STATUS[status]) || { label: status || '—', badge: 'default', dot: 'dot-default' };
}

export function StatusBadge({ status }: { status: string | null | undefined }) {
  const s = statusStyle(status);
  return (
    <span className={`badge ${s.badge}`}>
      <span className={`badge-dot ${s.dot}`} />
      {s.label}
    </span>
  );
}

export interface StatusOption {
  value: string;
  label: string;
  badge: string;
  dot: string;
}

// Only render stored images that are data URLs (guards against src injection).
export function isDataUrl(value: string | null | undefined): boolean {
  return !!value && value.startsWith('data:image/');
}

export function ImageLightbox({ src, onClose }: { src: string; onClose: () => void }) {
  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.85)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 9999,
        cursor: 'pointer',
      }}
      onClick={onClose}
    >
      <img src={src} style={{ maxWidth: '95vw', maxHeight: '95vh', borderRadius: 8 }} />
    </div>
  );
}

export function ImageCell({ value }: { value: string | null | undefined }) {
  const [open, setOpen] = useState(false);
  const src = typeof value === 'string' && value.startsWith('data:image/') ? value : null;
  if (!src) {
    return (
      <span className="badge waiting">
        <span className="badge-dot dot-waiting" />
        No Image
      </span>
    );
  }
  return (
    <>
      <img
        src={src}
        style={{ maxHeight: 60, maxWidth: 120, borderRadius: 4, cursor: 'pointer' }}
        onClick={() => setOpen(true)}
        title="Click to view full size"
      />
      {open && <ImageLightbox src={src} onClose={() => setOpen(false)} />}
    </>
  );
}

export function ImageUploadField({
  value,
  onChange,
  accept,
}: {
  value: string;
  onChange: (dataUrl: string) => void;
  accept?: string;
}) {
  return (
    <>
      <input
        type="file"
        accept={accept || 'image/*'}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          const reader = new FileReader();
          reader.onload = (ev) => onChange(ev.target?.result as string);
          reader.readAsDataURL(f);
        }}
      />
      {value && <img src={value} style={{ maxHeight: 200, maxWidth: '100%', borderRadius: 4, marginTop: 8 }} />}
    </>
  );
}

// A badge that, when clicked, reveals a dropdown of status options.
export function StatusSelect({
  value,
  options,
  onChange,
}: {
  value: string | null | undefined;
  options: StatusOption[];
  onChange: (v: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const cur = options.find((o) => o.value === value) || options[0];
  if (!cur) return <span>{value || '—'}</span>;
  return (
    <span style={{ position: 'relative', display: 'inline-block' }}>
      <span
        className={`badge ${cur.badge}`}
        style={{ cursor: 'pointer' }}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((o) => !o);
        }}
      >
        <span className={`badge-dot ${cur.dot}`} />
        {cur.label}
      </span>
      {open && (
        <>
          <div style={{ position: 'fixed', inset: 0, zIndex: 999 }} onClick={() => setOpen(false)} />
          <div className="dropdown">
            {options.map((o) => (
              <div
                key={o.value}
                className={`dropdown-item${o.value === value ? ' active' : ''}`}
                onClick={() => {
                  setOpen(false);
                  onChange(o.value);
                }}
              >
                {o.label}
              </div>
            ))}
          </div>
        </>
      )}
    </span>
  );
}
