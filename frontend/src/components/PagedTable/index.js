import React, { useState } from 'react';

const PagedTable = ({ heads, rows, render, size = 8 }) => {
  const [page, setPage] = useState(0);
  const pages = Math.max(1, Math.ceil(rows.length / size));
  const current = Math.min(page, pages - 1);
  return (
    <>
      <div className="sd-scroll">
        <table className="sd-table">
          <thead><tr>{heads.map((h) => <th key={h}>{h}</th>)}</tr></thead>
          <tbody>{rows.slice(current * size, (current + 1) * size).map((row, i) => render(row, current * size + i + 1))}</tbody>
        </table>
      </div>
      {pages > 1 && (
        <div className="sd-pager">
          <button type="button" disabled={current === 0} onClick={() => setPage(current - 1)}>Prev</button>
          {Array.from({ length: pages }, (_, n) => (
            <button type="button" key={n} className={n === current ? 'on' : ''} aria-current={n === current ? 'page' : undefined} onClick={() => setPage(n)}>{n + 1}</button>
          ))}
          <button type="button" disabled={current === pages - 1} onClick={() => setPage(current + 1)}>Next</button>
        </div>
      )}
    </>
  );
};

export default PagedTable;
