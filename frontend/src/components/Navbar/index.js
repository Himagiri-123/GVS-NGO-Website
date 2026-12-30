import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import './index.css';

const Navbar = () => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [language, setLanguage] = useState('EN'); 

  const [hash, setHash] = useState(window.location.hash || '#home');
  useEffect(() => {
    const update = () => setHash(window.location.hash || '#home');
    window.addEventListener('hashchange', update);
    return () => window.removeEventListener('hashchange', update);
  }, []);

  const toggleMenu = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen);
  };

  const toggleLanguage = () => {
    setLanguage(language === 'EN' ? 'తెలుగు' : 'EN');
  };

  return (
    <nav className="navbar">
      <a href="/#home" className="nav-left">
        <img src="/images/logo.png" alt="GVS Logo" className="nav-logo" />
        <span className="nav-title" id="nav-brand">Grameena Vikas Sangham</span>
      </a>

      <div className="hamburger" onClick={toggleMenu}>
        <i className={isMobileMenuOpen ? "fas fa-times" : "fas fa-bars"} style={{ color: 'white', fontSize: '24px' }}></i>
      </div>

      <div className={isMobileMenuOpen ? "nav-right active" : "nav-right"}>
        <a href="/#home" className={hash === '#home' ? 'active' : ''} onClick={toggleMenu}>Home</a>
        <a href="/#about" className={hash === '#about' ? 'active' : ''} onClick={toggleMenu}>About</a>
        <a href="/#initiatives" className={hash === '#initiatives' ? 'active' : ''} onClick={toggleMenu}>Initiatives</a>
        <a href="/#donate" className={hash === '#donate' ? 'active' : ''} onClick={toggleMenu}>Donate</a>
        <a href="/#contact" className={hash === '#contact' ? 'active' : ''} onClick={toggleMenu}>Contact</a>
        
        <div id="google_translate_element" className="translate-btn-container"></div>
        
        <Link to="/login" className="login-btn" onClick={toggleMenu}>Login</Link>
      </div>
    </nav>
  );
};

export default Navbar;