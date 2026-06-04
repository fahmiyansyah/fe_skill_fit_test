export function DataTable({ columns, onRowClick, onSort, rows, selectedId, sortBy, sortDirection }) {
  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.key}>
                {column.sortKey ? (
                  <button
                    type="button"
                    className="table-sort"
                    onClick={() => onSort?.(column.sortKey)}
                  >
                    <span>{column.label}</span>
                    <span className="table-sort__icon">
                      {sortBy === column.sortKey ? (sortDirection === 'asc' ? '↑' : '↓') : '↕'}
                    </span>
                  </button>
                ) : (
                  column.label
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.id}
              className={row.id === selectedId ? 'is-selected' : ''}
              onClick={() => onRowClick?.(row)}
            >
              {columns.map((column) => (
                <td key={column.key}>{column.render ? column.render(row) : row[column.key]}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
