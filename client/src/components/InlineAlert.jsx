export default function InlineAlert({ type = 'error', children, onDismiss }) {
  if (!children) return null;

  return (
    <div className={`inline-alert alert-${type}`} role={type === 'error' ? 'alert' : 'status'}>
      <span>{children}</span>
      {onDismiss && <button type="button" className="alert-dismiss" aria-label="Dismiss message" onClick={onDismiss}>×</button>}
    </div>
  );
}
