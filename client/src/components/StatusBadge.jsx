const statusClass = (value) => String(value || '').toLowerCase().replace(/[^a-z0-9]+/g, '-');

export default function StatusBadge({ value }) {
  return <span className={`status-badge status-${statusClass(value)}`}>{value || 'Unknown'}</span>;
}
