import { useEffect, useState } from 'react';

export function Desk() {
  const [dark, setDark] = useState(false);
  useEffect(() => setDark(document.documentElement.dataset.theme === 'dark'), []);
  function toggle() {
    const theme = dark ? 'light' : 'dark';
    document.documentElement.dataset.theme = theme;
    setDark(!dark);
    try {
      localStorage.setItem('paper-theme', theme);
    } catch {
      /* Private browsing can disable storage. */
    }
  }
  return (
    <>
      <div id="surface" aria-hidden="true" />
      <div className="stationery" aria-hidden="true">
        <div className="eraser" />
        <div className="pencil" />
      </div>
      <div className="desk">
        <button
          className="mode-toggle"
          onClick={toggle}
          aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {/* CSS picks the rocker position from data-theme, so it is right before React loads. */}
          <span className="light-switch" aria-hidden="true" />
        </button>
      </div>
    </>
  );
}
