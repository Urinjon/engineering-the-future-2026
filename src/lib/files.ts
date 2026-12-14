// File helpers: client-side downloads (CSV, JSON, SVG) and print layouts.

export function downloadBlob(filename: string, data: BlobPart, type: string) {
  const blob = new Blob([data], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function csvEscape(v: unknown): string {
  const s = v == null ? '' : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(rows: unknown[][]): string {
  // BOM so Excel opens UTF-8 correctly (Uzbek letters such as oʻ, gʻ).
  return '﻿' + rows.map((r) => r.map(csvEscape).join(',')).join('\r\n');
}

export function downloadCsv(filename: string, rows: unknown[][]) {
  downloadBlob(filename, toCsv(rows), 'text/csv;charset=utf-8');
}

export function downloadJson(filename: string, data: unknown) {
  downloadBlob(filename, JSON.stringify(data, null, 2), 'application/json');
}

/** Serialises an inline <svg> element into a standalone file, inlining brand fonts as family names. */
export function downloadSvgElement(svg: SVGSVGElement, filename: string) {
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  if (!clone.getAttribute('viewBox')) {
    const { width, height } = svg.getBoundingClientRect();
    clone.setAttribute('viewBox', `0 0 ${width} ${height}`);
  }
  const style = document.createElementNS('http://www.w3.org/2000/svg', 'style');
  style.textContent = "text{font-family:Inter,'Segoe UI',Arial,sans-serif}";
  clone.insertBefore(style, clone.firstChild);
  const xml = '<?xml version="1.0" encoding="UTF-8"?>\n' + new XMLSerializer().serializeToString(clone);
  downloadBlob(filename, xml, 'image/svg+xml');
}

/**
 * Prints a dedicated layout. The page size is injected for the duration of the
 * print job so A4 / A3 / A2 layouts each get the correct @page rule.
 */
export function printWithPage(size: 'A4' | 'A4 landscape' | 'A3 landscape' | 'A2 landscape' | 'A3' | 'A2', bodyClass: string) {
  const style = document.createElement('style');
  style.id = 'etf-print-page';
  style.textContent = `@page { size: ${size}; margin: 0; }`;
  document.head.appendChild(style);
  document.body.classList.add(bodyClass);
  const cleanup = () => {
    style.remove();
    document.body.classList.remove(bodyClass);
    window.removeEventListener('afterprint', cleanup);
  };
  window.addEventListener('afterprint', cleanup);
  // Let layout settle before opening the dialog.
  requestAnimationFrame(() => requestAnimationFrame(() => window.print()));
}
