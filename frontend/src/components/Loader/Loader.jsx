import React from 'react';
import '../Spinner/index.css';

const Loader = ({ text = 'Loading...' }) => (
  <div className="gvs-spinner-wrapper" role="status">
    <div className="gvs-spinner"></div>
    {text && <p className="gvs-spinner-text">{text}</p>}
    {text && [1, 2, 3].map((i) => <div className="sd-skeleton gvs-wide" key={i} />)}
  </div>
);

export default Loader;
