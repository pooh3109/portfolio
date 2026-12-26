const pool = document.getElementById('floatingPool');
const targetBox = document.getElementById('targetBox');
const ghostLayout = document.getElementById('ghostLayout');
const labelBtns = document.querySelectorAll('.label-btn[data-text]');
const poolChars = [];
let activeBtn = null;
let resizeTimer = null;

function createPoolItem(ch) {
  const el = document.createElement('span');
  el.className = 'pool-char';
  el.textContent = ch;
  el.style.setProperty('--drift-dur', `${(3.6 + Math.random() * 2.8).toFixed(2)}s`);
  el.style.setProperty('--drift-delay', `${(-Math.random() * 3).toFixed(2)}s`);
  el.style.setProperty('--drift-x', `${((Math.random() - 0.5) * 18).toFixed(1)}px`);
  el.style.setProperty('--drift-y', `${((Math.random() - 0.5) * 18).toFixed(1)}px`);
  pool.appendChild(el);
  return { el, char: ch };
}

function initPool(sampleTexts) {
  const bag = Array.from(sampleTexts.join('')).filter((ch) => ch !== '\n' && ch !== ' ');
  const maxLen = Math.max(...sampleTexts.map((t) => Array.from(t).length), 140);
  const poolSource = bag.slice(0, Math.max(maxLen, 160));

  poolSource.forEach((ch) => {
    poolChars.push(createPoolItem(ch));
  });
  scatterPool();
}

function ensurePoolCapacity(requiredCount) {
  while (poolChars.length < requiredCount) {
    const fallbackChar = poolChars[poolChars.length % Math.max(poolChars.length, 1)]?.char || '・';
    poolChars.push(createPoolItem(fallbackChar));
  }
}

function scatterItem(item, w, h) {
  item.el.classList.remove('is-aligned', 'is-landed');
  const sideLeft = Math.random() < 0.5;
  const x = sideLeft
    ? Math.random() * (w * 0.18)
    : w * 0.82 + Math.random() * (w * 0.18);
  const y = Math.random() * (h - 28);
  const r = (Math.random() - 0.5) * 60;
  item.el.style.setProperty('--x', `${x}px`);
  item.el.style.setProperty('--y', `${y}px`);
  item.el.style.setProperty('--r', `${r}deg`);
  item.el.style.transitionDelay = `${(Math.random() * 0.18).toFixed(2)}s`;
}

function scatterPool() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  activeBtn = null;
  labelBtns.forEach((b) => b.classList.remove('is-active'));

  poolChars.forEach((item) => scatterItem(item, w, h));
}

function triggerScanline() {
  if (!targetBox) return;
  targetBox.classList.remove('is-scanning');
  void targetBox.offsetWidth;
  targetBox.classList.add('is-scanning');
}

function alignTextToBox(btn) {
  const text = btn.dataset.text || '';
  activeBtn = btn;
  scatterPool();
  activeBtn = btn;

  btn.classList.add('is-active');
  btn.classList.remove('is-burst');
  void btn.offsetWidth;
  btn.classList.add('is-burst');
  triggerScanline();

  //ghostLayout.innerHTML = '';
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

  ensurePoolCapacity(slots.length);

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
    candidate.el.classList.remove('is-landed');
    candidate.el.classList.add('is-aligned');

    const delaySec = Math.min(idx * 0.008, 0.4);
    requestAnimationFrame(() => {
      candidate.el.style.transitionDelay = `${delaySec}s`;
      candidate.el.style.setProperty('--x', `${rect.left}px`);
      candidate.el.style.setProperty('--y', `${rect.top}px`);
      candidate.el.style.setProperty('--r', '0deg');

      // 飛来完了（0.7s + delay）に合わせて着地フラッシュを再生
      window.setTimeout(() => {
        if (candidate.el.classList.contains('is-aligned')) {
          candidate.el.classList.add('is-landed');
        }
      }, Math.round((0.7 + delaySec) * 1000));
    });
  });
}

labelBtns.forEach((btn) => {
  btn.addEventListener('click', () => alignTextToBox(btn));
});

document.getElementById('scatterBtn')?.addEventListener('click', scatterPool);

window.addEventListener('resize', () => {
  window.clearTimeout(resizeTimer);
  resizeTimer = window.setTimeout(() => {
    if (activeBtn) {
      alignTextToBox(activeBtn);
    } else {
      scatterPool();
    }
  }, 150);
});

initPool(Array.from(labelBtns).map((b) => b.dataset.text || ''));

function normalizeText(raw) {
  return String(raw).replace(/\r\n?/g, '\n');
}

function buildGhostSlots(text) {
  ghostLayout.innerHTML = '';
  const slots = [];

  for (const ch of Array.from(normalizeText(text))) {
    if (ch === '\n') {
      const br = document.createElement('span');
      br.className = 'line-break';
      br.setAttribute('aria-hidden', 'true');
      ghostLayout.appendChild(br);
      continue;
    }

    const span = document.createElement('span');
    span.textContent = ch === ' ' ? '\u00A0' : ch;
    ghostLayout.appendChild(span);

    if (ch !== ' ') {
      slots.push({ char: ch, el: span });
    }
  }

  return slots;
}