import React from 'react';
import '../Spinner/index.css';

const Loader = ({ text = 'Loading...' }) => (
  <div className="gvs-spinner-wrapper" role="status">
    <div className="gvs-spinner"></div>
    {text && <p className="gvs-spinner-text">{text}</p>}
  </div>
);

export default Loader;
