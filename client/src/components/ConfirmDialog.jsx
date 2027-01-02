import { useEffect } from 'react';
import { TriangleAlert } from 'lucide-react';
import { Button } from './Button.jsx';

export function ConfirmDialog({ request, onResolve }) {
  const { message, title = 'Please confirm', confirmLabel = 'Confirm', cancelLabel = 'Cancel' } = request;

  useEffect(() => {
    function onKey(event) {
      if (event.key === 'Escape') onResolve(false);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onResolve]);

  return (
    <div className="modal-backdrop" onClick={() => onResolve(false)}>
      <div
        className="modal-card confirm-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        aria-describedby="confirm-dialog-message"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="confirm-dialog-icon"><TriangleAlert size={22} /></div>
        <h2 id="confirm-dialog-title">{title}</h2>
        <p id="confirm-dialog-message">{message}</p>
        <div className="confirm-actions">
          <Button variant="secondary" autoFocus onClick={() => onResolve(false)}>{cancelLabel}</Button>
          <Button variant="danger" onClick={() => onResolve(true)}>{confirmLabel}</Button>
        </div>
      </div>
    </div>
  );
}
