// Minimal hash router. Hash routing keeps the platform working from any static
// host, from a sub-folder, and offline from the service-worker cache.
import { useEffect, useState } from 'react';

export interface Route {
  path: string;          // e.g. "/projects/rescuebot"
  parts: string[];       // ["projects", "rescuebot"]
  query: URLSearchParams;
  anchor: string;        // part after a second '#', for in-page sections
}

export function parseHash(hash: string): Route {
  const raw = hash.replace(/^#/, '') || '/';
  const [pathAndQuery, anchor = ''] = raw.split('#');
  const [path, qs = ''] = pathAndQuery.split('?');
  const clean = '/' + path.split('/').filter(Boolean).join('/');
  return { path: clean, parts: clean.split('/').filter(Boolean), query: new URLSearchParams(qs), anchor };
}

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(() => parseHash(window.location.hash));
  useEffect(() => {
    const on = () => setRoute(parseHash(window.location.hash));
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return route;
}

export function href(path: string): string {
  return '#' + (path.startsWith('/') ? path : '/' + path);
}

export function navigate(path: string): void {
  window.location.hash = href(path);
}
