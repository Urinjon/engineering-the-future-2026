import { useEffect, useState } from 'react';
import { flushQueue, getQueue, missingRequired, submitAnswers, type Answers, type SurveyConfig } from '../../lib/survey';
import { useOnline } from '../../lib/hooks';
import { Icon } from '../../components/Icon';

type Result = { kind: 'sent'; test: boolean } | { kind: 'queued' } | { kind: 'error'; message: string } | null;

export function SurveyForm({ config, source }: { config: SurveyConfig; source: 'web' | 'qr' }) {
  const [answers, setAnswers] = useState<Answers>({});
  const [step, setStep] = useState(0);
  const [result, setResult] = useState<Result>(null);
  const [busy, setBusy] = useState(false);
  const [showMissing, setShowMissing] = useState(false);
  const [queued, setQueued] = useState(getQueue().length);
  const online = useOnline();

  useEffect(() => {
    if (online && queued) flushQueue().then(() => setQueued(getQueue().length));
  }, [online, queued]);

  if (config.status === 'closed') {
    return <div className="notice"><Icon name="lock" /><div><strong>This survey is closed.</strong> Thank you for your interest.</div></div>;
  }

  const qs = config.questions;
  const q = qs[step];
  const missing = missingRequired(config, answers);
  const set = (id: string, v: Answers[string]) => setAnswers((a) => ({ ...a, [id]: v }));

  const submit = async () => {
    if (missing.length) { setShowMissing(true); setStep(qs.findIndex((x) => x.id === missing[0])); return; }
    setBusy(true);
    const r = await submitAnswers(answers, source);
    setBusy(false);
    if (r.ok) setResult({ kind: 'sent', test: r.test });
    else if (r.queued) { setResult({ kind: 'queued' }); setQueued(getQueue().length); }
    else setResult({ kind: 'error', message: r.error ?? 'Could not submit' });
  };

  if (result && result.kind !== 'error') {
    return (
      <div className="sv-done frame frame--pad" role="status">
        <span className="sv-done__icon"><Icon name="check" size={28} /></span>
        <h3>{result.kind === 'sent' ? 'Thank you — your answers were recorded.' : 'Saved on this device.'}</h3>
        {result.kind === 'sent' && result.test && <p className="muted">The survey is still in draft, so this response is stored as a test response and is not counted in the results.</p>}
        {result.kind === 'queued' && <p className="muted">There is no connection to the survey server right now. Your answers are kept on this device and will be sent automatically when the connection returns.</p>}
        <button className="btn btn--sm" onClick={() => { setAnswers({}); setStep(0); setResult(null); setShowMissing(false); }}>Submit another response</button>
      </div>
    );
  }

  const isMissing = showMissing && missing.includes(q.id);
  return (
    <form className="sv-form" onSubmit={(e) => { e.preventDefault(); step < qs.length - 1 ? setStep(step + 1) : submit(); }}>
      {config.status === 'draft' && config.draftNotice && (
        <div className="notice" style={{ marginBottom: 20 }}><Icon name="info" /><div><strong>Draft survey.</strong> {config.draftNotice}</div></div>
      )}
      {queued > 0 && <p className="sv-queue mono"><Icon name="wifi-off" size={14} /> {queued} response(s) waiting on this device to be sent</p>}
      <div className="sv-progress" aria-hidden="true">
        {qs.map((x, i) => <span key={x.id} className={i < step ? 'done' : i === step ? 'cur' : ''} />)}
      </div>
      <fieldset className={`sv-q${isMissing ? ' is-missing' : ''}`} key={q.id}>
        <legend>
          <span className="label">Question {step + 1} of {qs.length}{q.required ? '' : ' · optional'}</span>
          <span className="sv-q__text">{q.text}</span>
        </legend>
        {q.type === 'single' && (
          <div className="sv-opts">
            {q.options!.map((o) => (
              <label key={o.id} className="choice">
                <input type="radio" name={q.id} checked={answers[q.id] === o.id} onChange={() => set(q.id, o.id)} />
                <span>{o.label}</span>
              </label>
            ))}
          </div>
        )}
        {q.type === 'multi' && (
          <div className="sv-opts">
            {q.options!.map((o) => {
              const cur = (answers[q.id] as string[] | undefined) ?? [];
              const on = cur.includes(o.id);
              const full = !on && q.max != null && cur.length >= q.max;
              return (
                <label key={o.id} className={`choice${full ? ' is-disabled' : ''}`}>
                  <input type="checkbox" checked={on} disabled={full} onChange={() => set(q.id, on ? cur.filter((x) => x !== o.id) : [...cur, o.id])} />
                  <span>{o.label}</span>
                </label>
              );
            })}
            {q.max && <span className="muted sv-hint">Choose up to {q.max}.</span>}
          </div>
        )}
        {q.type === 'scale' && (
          <div className="sv-scale">
            <div className="sv-scale__row">
              {Array.from({ length: q.max! - q.min! + 1 }, (_, i) => q.min! + i).map((v) => (
                <label key={v} className={`sv-scale__btn${answers[q.id] === v ? ' is-on' : ''}`}>
                  <input type="radio" name={q.id} className="sr-only" checked={answers[q.id] === v} onChange={() => set(q.id, v)} />
                  {v}
                </label>
              ))}
            </div>
            <div className="sv-scale__ends muted"><span>{q.minLabel}</span><span>{q.maxLabel}</span></div>
          </div>
        )}
        {q.type === 'text' && (
          <textarea className="textarea sv-text" maxLength={q.maxLength} value={(answers[q.id] as string) ?? ''} onChange={(e) => set(q.id, e.target.value)} placeholder="Your answer (optional)" />
        )}
        {isMissing && <p className="sv-err" role="alert">Please answer this question.</p>}
      </fieldset>
      {result?.kind === 'error' && <p className="sv-err" role="alert">{result.message}</p>}
      <div className="sv-nav">
        <button type="button" className="btn" disabled={step === 0} onClick={() => setStep(step - 1)}><Icon name="arrow-left" size={16} /> Back</button>
        {step < qs.length - 1 ? (
          <button type="submit" className="btn btn--primary">Next <Icon name="arrow-right" size={16} /></button>
        ) : (
          <button type="submit" className="btn btn--primary" disabled={busy}>{busy ? 'Sending…' : 'Submit answers'}</button>
        )}
      </div>
      <p className="sv-privacy muted"><Icon name="shield" size={14} /> Anonymous: no names, emails or IP addresses are stored.</p>
    </form>
  );
}
