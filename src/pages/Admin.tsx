import { useCallback, useEffect, useState } from 'react';
import { invalidateContent, validatePortfolio, STATUS_LABEL, type ModuleStatus, type Portfolio } from '../lib/content';
import { validateConfig } from '../lib/survey';
import { validateBank } from '../lib/game';
import { toast, useDocumentTitle } from '../lib/hooks';
import { Icon } from '../components/Icon';

type Session = { reachable: boolean; enabled: boolean; admin: boolean };
type Tab = 'modules' | 'content' | 'survey' | 'files';

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const r = await fetch(`./api/admin/${path}`, { credentials: 'same-origin', ...init, headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) } });
  const body = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(body.error ?? `HTTP ${r.status}`);
  return body as T;
}
const VALIDATORS: Record<string, (d: unknown) => unknown> = {
  'portfolio.json': validatePortfolio, 'm10-survey.json': validateConfig, 'm13-smart-city.json': validateBank,
};
const fileToBase64 = (f: File) => new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = rej; r.readAsDataURL(f); });

export default function Admin() {
  useDocumentTitle('Admin');
  const [session, setSession] = useState<Session | null>(null);
  const [tab, setTab] = useState<Tab>('modules');
  const check = useCallback(() => {
    fetch('./api/admin/session', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((s) => setSession({ reachable: true, enabled: s.enabled, admin: s.admin }))
      .catch(() => setSession({ reachable: false, enabled: false, admin: false }));
  }, []);
  useEffect(check, [check]);

  return (
    <div className="container admin">
      <div className="admin__head">
        <span className="eyebrow"><Icon name="lock" size={14} /> Protected</span>
        <h1>Administration</h1>
      </div>
      {!session && <p className="muted">Checking server…</p>}
      {session && !session.reachable && (
        <div className="notice"><Icon name="info" /><div><strong>The admin panel needs the platform server.</strong> It is not available on a static copy or offline. Start the server with <code>npm start</code> (see README) and open this page from it.</div></div>
      )}
      {session?.reachable && !session.enabled && (
        <div className="notice"><Icon name="info" /><div><strong>Admin is disabled.</strong> Set <code>ADMIN_PASSWORD</code> and <code>SESSION_SECRET</code> in the server's <code>.env</code> file (copy <code>.env.example</code>) and restart the server.</div></div>
      )}
      {session?.reachable && session.enabled && !session.admin && <Login onDone={check} />}
      {session?.admin && (
        <>
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <div className="tabs" role="tablist">
              {([['modules', 'Modules'], ['content', 'Content files'], ['survey', 'Survey'], ['files', 'Files']] as [Tab, string][]).map(([t, l]) => (
                <button key={t} role="tab" className="tab" aria-selected={tab === t} onClick={() => setTab(t)}>{l}</button>
              ))}
            </div>
            <button className="btn btn--sm btn--ghost" onClick={() => api('logout', { method: 'POST' }).finally(check)}>Sign out</button>
          </div>
          <div className="admin__body">
            {tab === 'modules' && <ModulesTab />}
            {tab === 'content' && <ContentTab />}
            {tab === 'survey' && <SurveyTab />}
            {tab === 'files' && <FilesTab />}
          </div>
        </>
      )}
    </div>
  );
}

function Login({ onDone }: { onDone: () => void }) {
  const [pw, setPw] = useState('');
  const [err, setErr] = useState<string | null>(null);
  return (
    <form className="admin__login frame frame--pad" onSubmit={async (e) => {
      e.preventDefault();
      try { await api('login', { method: 'POST', body: JSON.stringify({ password: pw }) }); setPw(''); onDone(); } catch (x) { setErr((x as Error).message); }
    }}>
      <label className="field"><span>Admin password</span><input className="input" type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} required /></label>
      {err && <p className="sv-err">{err}</p>}
      <button className="btn btn--primary" type="submit">Sign in</button>
    </form>
  );
}

function ModulesTab() {
  const [p, setP] = useState<Portfolio | null>(null);
  const [dirty, setDirty] = useState(false);
  useEffect(() => { api<Portfolio>('content/portfolio.json').then(setP).catch((e) => toast(e.message)); }, []);
  if (!p) return <p className="muted">Loading…</p>;
  const upd = (i: number, fn: (m: Portfolio['modules'][number]) => void) => { const c = structuredClone(p); fn(c.modules[i]); setP(c); setDirty(true); };
  const saveAll = async () => {
    try { validatePortfolio(p); await api('content/portfolio.json', { method: 'PUT', body: JSON.stringify(p) }); invalidateContent(); setDirty(false); toast('Modules saved'); } catch (e) { toast((e as Error).message); }
  };
  return (
    <div>
      <p className="muted">Module status and build checklists. Be honest: tick an item only when it is really finished.</p>
      {p.modules.map((m, i) => (
        <div key={m.id} className="admin-mod">
          <div className="admin-mod__head">
            <strong><span className="mono cyan">{m.number}</span> {m.title}</strong>
            <select className="select" value={m.status} onChange={(e) => upd(i, (x) => { x.status = e.target.value as ModuleStatus; })}>
              {(Object.keys(STATUS_LABEL) as ModuleStatus[]).map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
            </select>
          </div>
          <ul className="admin-mod__list">
            {m.checklist.map((c, j) => (
              <li key={j}><label><input type="checkbox" checked={c.done} onChange={(e) => upd(i, (x) => { x.checklist[j].done = e.target.checked; })} /> {c.label}</label></li>
            ))}
          </ul>
        </div>
      ))}
      <button className="btn btn--primary" disabled={!dirty} onClick={saveAll}>Save changes</button>
    </div>
  );
}

function ContentTab() {
  const [files, setFiles] = useState<{ file: string; edited: boolean }[]>([]);
  const [file, setFile] = useState('');
  const [text, setText] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const refresh = () => api<{ file: string; edited: boolean }[]>('content').then(setFiles).catch((e) => toast(e.message));
  useEffect(() => { refresh(); }, []);
  const open = (f: string) => { setFile(f); setErr(null); api<unknown>(`content/${f}`).then((d) => setText(JSON.stringify(d, null, 2))).catch((e) => setErr(e.message)); };
  const saveFile = async () => {
    let data: unknown;
    try { data = JSON.parse(text); } catch (e) { setErr(`Invalid JSON: ${(e as Error).message}`); return; }
    try { VALIDATORS[file]?.(data); } catch (e) { setErr((e as Error).message); return; }
    try { await api(`content/${file}`, { method: 'PUT', body: JSON.stringify(data) }); setErr(null); invalidateContent(file); toast(`${file} saved`); refresh(); } catch (e) { setErr((e as Error).message); }
  };
  const revert = async () => { if (!confirm(`Discard edits and restore the original ${file}?`)) return; await api(`content/${file}`, { method: 'DELETE' }); invalidateContent(file); open(file); refresh(); toast('Original restored'); };
  return (
    <div className="admin-content">
      <ul className="admin-files">
        {files.map((f) => <li key={f.file}><button className={file === f.file ? 'is-on' : ''} onClick={() => open(f.file)}>{f.file}{f.edited && <span className="status status--dev">edited</span>}</button></li>)}
      </ul>
      <div>
        {!file && <p className="muted">Choose a content file. All academic content (texts, questions, references, downloads) lives in these files. Edits are validated before saving and stored separately from the original, so they survive rebuilds and can be reverted.</p>}
        {file && (
          <>
            <textarea className="textarea admin-editor" value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} aria-label={`Contents of ${file}`} />
            {err && <p className="sv-err" role="alert">{err}</p>}
            <div className="row"><button className="btn btn--primary" onClick={saveFile}>Validate &amp; save</button>{files.find((f) => f.file === file)?.edited && <button className="btn btn--ghost" onClick={revert}>Revert to original</button>}</div>
          </>
        )}
      </div>
    </div>
  );
}

function SurveyTab() {
  const [status, setStatus] = useState<string>('');
  const [cfg, setCfg] = useState<Record<string, unknown> | null>(null);
  const [caption, setCaption] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { api<Record<string, unknown>>('content/m10-survey.json').then((c) => { setCfg(c); setStatus(String(c.status)); }); }, []);
  const saveStatus = async () => {
    if (!cfg) return;
    if (status === 'open' && !confirm('Open the survey? New responses will be counted as real results.')) return;
    await api('content/m10-survey.json', { method: 'PUT', body: JSON.stringify({ ...cfg, status }) }); invalidateContent('m10-survey.json'); toast(`Survey is now ${status}`);
  };
  const upload = async (f: File) => {
    setBusy(true);
    try { await api('upload', { method: 'POST', body: JSON.stringify({ name: f.name, dataBase64: await fileToBase64(f), kind: 'evidence', caption }) }); setCaption(''); toast('Evidence uploaded'); } catch (e) { toast((e as Error).message); }
    setBusy(false);
  };
  return (
    <div className="admin-grid">
      <div className="frame frame--pad">
        <h4>Survey status</h4>
        <p className="muted small">Draft: answers are stored as test responses and not counted. Open: answers count as real results. Closed: no new answers.</p>
        <div className="row"><select className="select" value={status} onChange={(e) => setStatus(e.target.value)}><option value="draft">Draft</option><option value="open">Open</option><option value="closed">Closed</option></select><button className="btn" onClick={saveStatus}>Apply</button></div>
        <p className="muted small" style={{ marginTop: 12 }}>To change the questions, edit <code>m10-survey.json</code> in Content files.</p>
      </div>
      <div className="frame frame--pad">
        <h4>Results</h4>
        <div className="row">
          <a className="btn" href="./api/admin/survey/export.csv"><Icon name="download" size={16} /> Export real responses (CSV)</a>
          <a className="btn btn--ghost" href="./api/admin/survey/export.csv?includeTest=1">Include test responses</a>
        </div>
        <button className="btn btn--ghost" style={{ marginTop: 12 }} onClick={async () => { if (confirm('Delete all test responses?')) { const r = await api<{ remaining: number }>('survey/test-responses', { method: 'DELETE' }); toast(`Test responses deleted. ${r.remaining} real responses kept.`); } }}><Icon name="trash" size={16} /> Delete test responses</button>
      </div>
      <div className="frame frame--pad">
        <h4>Evidence (photo / video)</h4>
        <label className="field"><span>Caption</span><input className="input" value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="e.g. Students answering the survey in the library, 12 December 2026" /></label>
        <label className="btn" style={{ marginTop: 12 }}><Icon name="upload" size={16} /> {busy ? 'Uploading…' : 'Choose image or video'}<input type="file" hidden accept="image/jpeg,image/png,image/webp,video/mp4,video/webm" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} /></label>
      </div>
    </div>
  );
}

function FilesTab() {
  const [files, setFiles] = useState<{ name: string; url: string; size: number }[]>([]);
  const [busy, setBusy] = useState(false);
  const refresh = () => api<typeof files>('uploads').then(setFiles).catch(() => {});
  useEffect(() => { refresh(); }, []);
  const upload = async (f: File) => {
    setBusy(true);
    try { const r = await api<{ url: string }>('upload', { method: 'POST', body: JSON.stringify({ name: f.name, dataBase64: await fileToBase64(f), kind: 'file' }) }); toast(`Uploaded: ${r.url}`); refresh(); } catch (e) { toast((e as Error).message); }
    setBusy(false);
  };
  return (
    <div>
      <p className="muted measure">Upload presentations, PDFs and images. To make a file downloadable, copy its address into the module's <code>downloads</code> entry in <code>portfolio.json</code> (field <code>file</code>, without the leading slash) and set <code>status</code> to <code>"available"</code>.</p>
      <label className="btn btn--primary"><Icon name="upload" size={16} /> {busy ? 'Uploading…' : 'Upload file'}<input type="file" hidden onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} /></label>
      <table className="table" style={{ marginTop: 20 }}>
        <thead><tr><th>File</th><th>Address</th><th>Size</th></tr></thead>
        <tbody>{files.map((f) => <tr key={f.name}><td>{f.name}</td><td className="mono"><a href={f.url} target="_blank" rel="noopener">{f.url.slice(1)}</a></td><td className="mono">{(f.size / 1024).toFixed(0)} KB</td></tr>)}</tbody>
      </table>
    </div>
  );
}
