import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const ScrollToTop = () => {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (pathname === '/' && hash) return;
    window.scrollTo(0, 0);
    document.querySelector('.main-content main.main-content')?.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
};

export default ScrollToTop;
