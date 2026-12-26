const pool = document.getElementById('floatingPool');
const ghostLayout = document.getElementById('ghostLayout');
const labelBtns = document.querySelectorAll('.label-btn[data-text]');
const poolChars = [];

function initPool(sampleTexts) {
  const bag = Array.from(sampleTexts.join(''));
  const maxLen = Math.max(...sampleTexts.map(t => Array.from(t).length));
  const poolSource = bag.slice(0, Math.max(maxLen, 140));

  poolSource.forEach((ch) => {
    if (ch === '\n' || ch === ' ') return;
    const el = document.createElement('span');
    el.className = 'pool-char';
    el.textContent = ch;
    pool.appendChild(el);
    poolChars.push({ el, char: ch });
  });
  scatterPool();
}

function scatterPool() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  labelBtns.forEach(b => b.classList.remove('is-active'));

  poolChars.forEach((item) => {
    item.el.classList.remove('is-aligned');
    const sideLeft = Math.random() < 0.5;
    const x = sideLeft
      ? Math.random() * (w * 0.14)
      : w * 0.86 + Math.random() * (w * 0.1);
    const y = Math.random() * (h - 28);
    const r = (Math.random() - 0.5) * 60;
    item.el.style.setProperty('--x', `${x}px`);
    item.el.style.setProperty('--y', `${y}px`);
    item.el.style.setProperty('--r', `${r}deg`);
    item.el.style.transitionDelay = `${Math.random() * 0.18}s`;
  });
}

function alignTextToBox(btn) {
  const text = btn.dataset.text || '';
  scatterPool();

  btn.classList.add('is-active');
  btn.classList.remove('is-burst');
  void btn.offsetWidth;
  btn.classList.add('is-burst');

  ghostLayout.innerHTML = '';
  const slots = [];
  for (const ch of Array.from(text)) {
    if (ch === '\n') {
      ghostLayout.appendChild(document.createElement('br'));
      continue;
    }
    const span = document.createElement('span');
    span.textContent = ch === ' ' ? '\u00A0' : ch;
    ghostLayout.appendChild(span);
    if (ch !== ' ') slots.push({ char: ch, el: span });
  }

  const used = new Set();
  slots.forEach((slot, idx) => {
    const rect = slot.el.getBoundingClientRect();
    let candidateIndex = poolChars.findIndex((p, i) => !used.has(i) && p.char === slot.char);
    if (candidateIndex === -1) {
      candidateIndex = poolChars.findIndex((_, i) => !used.has(i));
    }
    if (candidateIndex === -1) return;

    const candidate = poolChars[candidateIndex];
    used.add(candidateIndex);
    candidate.el.textContent = slot.char;
    candidate.el.classList.add('is-aligned');

    requestAnimationFrame(() => {
      candidate.el.style.transitionDelay = `${Math.min(idx * 0.008, 0.4)}s`;
      candidate.el.style.setProperty('--x', `${rect.left}px`);
      candidate.el.style.setProperty('--y', `${rect.top}px`);
      candidate.el.style.setProperty('--r', `0deg`);
    });
  });
}

labelBtns.forEach((btn) => {
  btn.addEventListener('click', () => alignTextToBox(btn));
});

document.getElementById('scatterBtn').addEventListener('click', scatterPool);

initPool(Array.from(labelBtns).map(b => b.dataset.text || ''));