export function Toast({ message, type = 'info' }) {
  if (!message) return null;
  return <div className={`toast toast-${type}`} role={type === 'error' ? 'alert' : 'status'}>{message}</div>;
}
