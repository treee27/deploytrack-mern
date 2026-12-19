export default function DataTable({ columns, rows, loading, emptyMessage = 'No data found.' }) {
  if (loading) {
    return <div className="table-state" role="status"><span className="spinner" /> Loading...</div>;
  }

  if (!rows.length) return <div className="table-state">{emptyMessage}</div>;

  return (
    <div className="table-scroll">
      <table className="data-table">
        <thead>
          <tr>{columns.map((column) => <th key={column.key}>{column.label}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row._id}>
              {columns.map((column) => (
                <td key={column.key}>
                  {column.render ? column.render(row) : row[column.key] || '—'}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
