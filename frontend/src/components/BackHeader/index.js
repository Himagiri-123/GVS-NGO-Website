import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';

// Pages that already have their own header
const skip = ['/', '/privacy-policy', '/terms-of-service'];

const BackHeader = () => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  if (skip.includes(pathname)) return null;
  const home = pathname.startsWith('/admin') && localStorage.getItem('userInfo') ? '/admin-dashboard' : '/';
  const goBack = () => (window.history.state?.idx > 0 ? navigate(-1) : navigate('/'));
  return (
    <header className="back-header">
      <button type="button" onClick={goBack} aria-label="Go back">&#8592;</button>
      <span>Grameena Vikas Sangham</span>
      <Link to={home} className="back-home">&#8962; Home</Link>
    </header>
  );
};

export default BackHeader;
