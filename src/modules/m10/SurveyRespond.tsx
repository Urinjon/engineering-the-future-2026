import { useEffect, useState } from 'react';
import { validateConfig, type SurveyConfig } from '../../lib/survey';
import { fetchJson } from '../../lib/content';
import { useDocumentTitle } from '../../lib/hooks';
import { Loading, LogoMark } from '../../components/Chrome';
import { SurveyForm } from './SurveyForm';

/** Phone-first page opened from the QR code: no site chrome, just the questionnaire. */
export default function SurveyRespond() {
  useDocumentTitle('Internet Survey');
  const [config, setConfig] = useState<SurveyConfig | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    // The server's copy is authoritative (it may have been edited in the admin panel)
    fetch('./api/survey', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => setConfig(validateConfig(d)))
      .catch(() => fetchJson('m10-survey.json', validateConfig).then(setConfig).catch((e: Error) => setError(e.message)));
  }, []);
  const source = new URLSearchParams(window.location.hash.split('?')[1] ?? '').get('src') === 'qr' ? 'qr' : 'web';
  return (
    <div className="sv-mobile">
      <header className="sv-mobile__head">
        <LogoMark size={28} />
        <span className="mono">EXHIBIT 10 · INTERNET SURVEY</span>
      </header>
      <div className="sv-mobile__body">
        {!config && !error && <Loading />}
        {error && <p className="sv-err">{error}</p>}
        {config && (
          <>
            <h1 className="sv-mobile__title">{config.title}</h1>
            <p className="muted">{config.intro}</p>
            <SurveyForm config={config} source={source} />
          </>
        )}
      </div>
    </div>
  );
}
