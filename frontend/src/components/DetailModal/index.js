import React from 'react';

const DetailModal = ({ title, photo, rows, children, onClose }) => (
  <div className="dm-back" onClick={onClose}>
    <div className="dm" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
      {photo ? <img src={photo} alt="" /> : <span className="sd-avatar">👤</span>}
      <h3>{title}</h3>
      {rows.map(([label, value]) => <p key={label}><b>{label}</b><span>{value || '—'}</span></p>)}
      <div className="dm-actions">{children}<button type="button" onClick={onClose}>Close</button></div>
    </div>
  </div>
);

export default DetailModal;
