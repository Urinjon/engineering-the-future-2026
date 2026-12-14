import { Component, useEffect, useState, type ReactNode } from 'react';
import { href, type Route } from '../lib/router';
import { usePortfolio, STATUS_CLASS, STATUS_LABEL, type ModuleStatus } from '../lib/content';
import { useOnline, useToastMessage } from '../lib/hooks';
import { Icon } from './Icon';

export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <g stroke="#00C8EF" strokeWidth="2.2" strokeLinecap="square">
        <rect x="18" y="18" width="28" height="28" />
        <path d="M24 18v-8M32 18v-8M40 18v-8M24 46v8M32 46v8M40 46v8M18 24h-8M18 32h-8M18 40h-8M46 24h8M46 32h8M46 40h8" />
      </g>
      <path d="M25 25h14M25 25v14h14M25 32h10" stroke="#F5F8FC" strokeWidth="2.6" strokeLinecap="square" />
      <circle cx="39" cy="32" r="2.8" fill="#FFB547" />
    </svg>
  );
}

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="logo">
      <LogoMark size={compact ? 28 : 34} />
      <span className="logo__type">
        <span className="logo__name">Engineering the Future</span>
        {!compact && <span className="logo__year">2026</span>}
      </span>
    </span>
  );
}

export function StatusChip({ status }: { status: ModuleStatus }) {
  return <span className={`status ${STATUS_CLASS[status]}`}>{STATUS_LABEL[status]}</span>;
}

const NAV = [
  { path: '/', label: 'Home' },
  { path: '/exhibition', label: 'Exhibition' },
  { path: '/projects', label: 'Projects' },
  { path: '/lab', label: 'Interactive Lab' },
  { path: '/about', label: 'About' },
  { path: '/resources', label: 'Resources' },
];

function isActive(route: Route, path: string) {
  if (path === '/') return route.path === '/';
  return route.path === path || route.path.startsWith(path + '/');
}

export function Header({ route }: { route: Route }) {
  const { data } = usePortfolio();
  const [open, setOpen] = useState(false);
  const [projectsOpen, setProjectsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => { setOpen(false); setProjectsOpen(false); }, [route.path]);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  useEffect(() => {
    if (!projectsOpen) return;
    const close = (e: MouseEvent) => {
      if (!(e.target as HTMLElement).closest('.nav__projects')) setProjectsOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setProjectsOpen(false);
    document.addEventListener('click', close);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('click', close); document.removeEventListener('keydown', esc); };
  }, [projectsOpen]);

  const currentModule = data?.modules.find((m) => route.parts[0] === 'projects' && route.parts[1] === m.slug);

  return (
    <header className={`site-header${scrolled ? ' is-scrolled' : ''}`}>
      <a className="skip-link" href="#main">Skip to content</a>
      <div className="site-header__inner">
        <a href={href('/')} className="site-header__brand" aria-label="Engineering the Future — Home">
          <Logo compact />
        </a>
        {currentModule && (
          <span className="site-header__where mono" aria-live="polite">
            <span className="cyan">M{currentModule.number}</span> / {currentModule.title}
          </span>
        )}
        <nav className={`nav${open ? ' is-open' : ''}`} aria-label="Main">
          {NAV.map((n) =>
            n.path === '/projects' ? (
              <div className="nav__projects" key={n.path}>
                <button
                  className={`nav__link${isActive(route, n.path) ? ' is-active' : ''}`}
                  aria-expanded={projectsOpen}
                  aria-haspopup="true"
                  onClick={() => setProjectsOpen((v) => !v)}
                >
                  Projects <Icon name="chevron-down" size={14} />
                </button>
                {projectsOpen && data && (
                  <div className="mega" role="menu">
                    <div className="mega__head">
                      <span className="label">8 academic projects</span>
                      <a href={href('/projects')} className="mega__all">All projects <Icon name="arrow-right" size={14} /></a>
                    </div>
                    <ul className="mega__list">
                      {data.modules.map((m) => (
                        <li key={m.id}>
                          <a role="menuitem" href={href(`/projects/${m.slug}`)} className="mega__item">
                            <span className="mega__num">{m.number}</span>
                            <span>
                              <span className="mega__title">{m.title}</span>
                              <span className="mega__sub">{m.exhibit}</span>
                            </span>
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ) : (
              <a key={n.path} href={href(n.path)} className={`nav__link${isActive(route, n.path) ? ' is-active' : ''}`} aria-current={isActive(route, n.path) ? 'page' : undefined}>
                {n.label}
              </a>
            ),
          )}
          <a href={href('/expo')} className="btn btn--sm nav__expo">
            <Icon name="monitor" size={16} /> Exhibition Mode
          </a>
        </nav>
        <button className="btn btn--icon btn--ghost nav-toggle" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} onClick={() => setOpen((v) => !v)}>
          <Icon name={open ? 'x' : 'menu'} size={22} />
        </button>
      </div>
    </header>
  );
}

export function Footer() {
  const { data } = usePortfolio();
  return (
    <footer className="site-footer">
      <div className="container site-footer__grid">
        <div>
          <Logo />
          <p className="muted site-footer__slogan">Explore. Create. Communicate.</p>
        </div>
        <div>
          <span className="label">Projects</span>
          <ul className="site-footer__list">
            {data?.modules.map((m) => (
              <li key={m.id}><a href={href(`/projects/${m.slug}`)}>{m.number} · {m.title}</a></li>
            ))}
          </ul>
        </div>
        <div>
          <span className="label">Platform</span>
          <ul className="site-footer__list">
            <li><a href={href('/exhibition')}>Exhibition</a></li>
            <li><a href={href('/lab')}>Interactive Lab</a></li>
            <li><a href={href('/about')}>Student Profile</a></li>
            <li><a href={href('/resources')}>Resources &amp; Downloads</a></li>
            <li><a href={href('/expo')}>Exhibition Mode</a></li>
          </ul>
        </div>
        <div>
          <span className="label">Academic context</span>
          <p className="site-footer__meta">
            {data?.student.university}<br />
            {data?.student.faculty}<br />
            English Language · {data?.student.academicYear}
          </p>
        </div>
      </div>
      <div className="container site-footer__base">
        <span className="mono">ETF-2026 · Interactive English Language &amp; Engineering Portfolio</span>
        <a href={href('/admin')} className="muted">Admin</a>
      </div>
    </footer>
  );
}

export function NetworkPill() {
  const online = useOnline();
  if (online) return null;
  return (
    <div className="net-pill" role="status">
      <Icon name="wifi-off" size={14} /> Offline — local exhibits available
    </div>
  );
}

export function Toaster() {
  const msg = useToastMessage();
  return msg ? <div className="toast" role="status">{msg}</div> : null;
}

export function Loading({ label = 'Loading' }: { label?: string }) {
  return (
    <div className="loading" role="status" aria-live="polite">
      <span className="loading__bar" />
      <span className="label">{label}</span>
    </div>
  );
}

export function ContentErrorView({ message }: { message: string }) {
  return (
    <div className="container section">
      <div className="notice">
        <Icon name="info" />
        <div>
          <strong>This content could not be loaded.</strong>
          <p className="mono" style={{ margin: '6px 0 0' }}>{message}</p>
        </div>
      </div>
    </div>
  );
}

export class ErrorBoundary extends Component<{ children: ReactNode; label?: string }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) { return { error }; }
  componentDidCatch(error: Error) { console.warn('[ETF] section failed:', error.message); }
  render() {
    if (this.state.error) {
      return (
        <div className="container section--tight">
          <div className="notice">
            <Icon name="info" />
            <div>
              <strong>{this.props.label ?? 'This section'} stopped working.</strong>{' '}
              The rest of the platform is unaffected.
              <div style={{ marginTop: 10 }}>
                <button className="btn btn--sm" onClick={() => this.setState({ error: null })}>Try again</button>
              </div>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
