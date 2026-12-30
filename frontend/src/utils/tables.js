// Public initiative pages: labels table cells so CSS can show rows as cards on mobile,
// hides blank rows, and shows a message when a table has no data.
const enhance = () => {
  if (!window.location.pathname.startsWith('/initiative/')) return;
  document.querySelectorAll('table').forEach((table) => {
    const heads = [...table.querySelectorAll('thead th')].map((th) => th.textContent.trim());
    const rows = [...table.querySelectorAll('tbody tr')];
    let visible = 0;
    rows.forEach((row) => {
      const cells = [...row.children];
      const blank = cells.every((c) => ['', '-'].includes(c.textContent.trim()) && !c.querySelector('img,input,button,a'));
      row.toggleAttribute('data-blank', blank);
      if (!blank) visible += 1;
      if (heads.length === cells.length) {
        table.setAttribute('data-cards', '');
        cells.forEach((c, i) => c.setAttribute('data-label', heads[i]));
      }
    });
    table.toggleAttribute('data-empty', visible === 0);
  });
};
let queued = false;
new MutationObserver(() => {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => { queued = false; enhance(); });
}).observe(document.body, { childList: true, subtree: true });
