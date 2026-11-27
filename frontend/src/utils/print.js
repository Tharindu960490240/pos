// Print just one element (receipt, kitchen ticket or labels) without the rest of the app.
//
// Previously the whole app was hidden with `visibility: hidden`, but hidden content still
// takes up space, so the browser printed several blank pages after the receipt.
// Now the element is copied into its own print container, everything else is removed
// from the printout (display: none), and the paper size is set to the content's exact size
// so a receipt prints on one page (thermal printers cut right after it).

const MM_PER_PX = 25.4 / 96;

const PAPER = {
  '80mm': { width: 72, page: 80 },   // printable width ≈ 72 mm on 80 mm rolls
  '58mm': { width: 48, page: 58 },   // printable width ≈ 48 mm on 58 mm rolls
  A4: { width: 180, page: null },    // normal page
};

function ensureStyle() {
  let style = document.getElementById('print-page-style');
  if (!style) {
    style = document.createElement('style');
    style.id = 'print-page-style';
    document.head.appendChild(style);
  }
  return style;
}

/**
 * printElement(element, { paper: '80mm' | '58mm' | 'A4' | 'labels-a4' | 'labels-roll' })
 */
export function printElement(element, { paper = '80mm' } = {}) {
  if (!element) return;
  document.getElementById('print-root')?.remove();

  const root = document.createElement('div');
  root.id = 'print-root';
  root.dataset.paper = paper;
  root.appendChild(element.cloneNode(true));
  // Measure off-screen at the real printed width.
  const conf = PAPER[paper];
  Object.assign(root.style, {
    display: 'block', position: 'absolute', left: '-10000px', top: '0', background: '#fff',
    width: conf ? `${conf.width}mm` : paper === 'labels-roll' ? '50mm' : '190mm',
  });
  document.body.appendChild(root);

  const heightMm = Math.ceil(root.getBoundingClientRect().height * MM_PER_PX) + 6;
  let page;
  if (paper === 'labels-roll') page = '@page { size: 50mm 30mm; margin: 0; }';
  else if (paper === 'labels-a4') page = '@page { size: A4; margin: 8mm 6mm; }';  // 3 × 8 = 24 labels
  else if (paper === 'A4') page = '@page { size: A4; margin: 10mm; }';
  else page = `@page { size: ${conf.page}mm ${Math.max(heightMm, 40)}mm; margin: 0 ${(conf.page - conf.width) / 2}mm; }`;
  ensureStyle().textContent = page;

  root.removeAttribute('style');
  document.documentElement.classList.add('printing');

  const cleanup = () => {
    document.documentElement.classList.remove('printing');
    root.remove();
    window.removeEventListener('afterprint', cleanup);
  };
  window.addEventListener('afterprint', cleanup);
  // Give the browser a frame to apply the new page size before opening the dialog.
  requestAnimationFrame(() => setTimeout(() => window.print(), 30));
}
