import { createPortal } from 'react-dom';
import type { ReactNode } from 'react';

/**
 * A print-only layout rendered directly under <body>. During printWithPage()
 * the body gets the matching class and every other top-level element is
 * hidden, so the sheet prints alone on its own paper size.
 */
export function PrintSheet({ kind, className = '', children }: { kind: 'print-report' | 'print-leaflet' | 'print-a3' | 'print-a2'; className?: string; children: ReactNode }) {
  return createPortal(<div className={`print-only ${kind} ${className}`}>{children}</div>, document.body);
}
