import { href } from '../lib/router';
import { useDocumentTitle } from '../lib/hooks';

export default function NotFound() {
  useDocumentTitle('Not found');
  return (
    <section className="container section notfound">
      <span className="eyebrow">Error 404</span>
      <h1>Off the map.</h1>
      <p className="lead">This part of the exhibition does not exist.</p>
      <div className="row"><a className="btn btn--primary" href={href('/')}>Home</a><a className="btn" href={href('/exhibition')}>Exhibition</a></div>
    </section>
  );
}
