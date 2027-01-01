import React, { useEffect, useState } from 'react';

const NetworkBanner = () => {
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => { window.removeEventListener('online', update); window.removeEventListener('offline', update); };
  }, []);
  if (online) return null;
  return (
    <div className="net-banner" role="status">
      No internet connection — showing the available view.
      <button type="button" onClick={() => navigator.onLine && window.location.reload()}>Retry</button>
    </div>
  );
};

export default NetworkBanner;
