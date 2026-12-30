// Global loading indicator and busy buttons for every API call.
let lastButton = null;
let pending = 0;
document.addEventListener('click', (e) => { lastButton = e.target.closest?.('button') || null; }, true);
document.addEventListener('submit', (e) => { lastButton = e.nativeEvent?.submitter || e.submitter || lastButton; }, true);

const pill = document.createElement('div');
pill.className = 'gvs-pill';
pill.textContent = 'Loading… the server may take up to a minute to wake up';

const wrapped = window.fetch;
window.fetch = async (input, options = {}) => {
  const isRead = !options.method || options.method.toUpperCase() === 'GET';
  // Never touch a button that the page itself has already disabled.
  const button = !isRead && lastButton && (lastButton.dataset.busy || !lastButton.disabled) ? lastButton : null;
  if (button) { button.disabled = true; button.dataset.busy = Number(button.dataset.busy || 0) + 1; }
  let timer;
  if (isRead) {
    pending += 1;
    timer = setTimeout(() => document.body.appendChild(pill), 800);
  }
  try {
    return await wrapped(input, options);
  } finally {
    if (button) {
      button.dataset.busy -= 1;
      if (button.dataset.busy === '0') { button.disabled = false; delete button.dataset.busy; }
    }
    if (isRead) {
      clearTimeout(timer);
      pending -= 1;
      if (!pending) pill.remove();
    }
  }
};
