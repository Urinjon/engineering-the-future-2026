import { lazy, Suspense, useCallback, useEffect, useState, type ComponentType, type LazyExoticComponent } from 'react';
import { useRoute } from '../lib/router';
import { usePortfolio, type ModuleMeta, type Portfolio } from '../lib/content';
import { ContentErrorView, ErrorBoundary, Footer, Header, Loading, NetworkPill, Toaster } from '../components/Chrome';
import { Intro, markIntroSeen, shouldShowIntro } from '../components/Intro';

const Home = lazy(() => import('../pages/Home'));
const Exhibition = lazy(() => import('../pages/Exhibition'));
const Projects = lazy(() => import('../pages/Projects'));
const Lab = lazy(() => import('../pages/Lab'));
const About = lazy(() => import('../pages/About'));
const Resources = lazy(() => import('../pages/Resources'));
const ExpoMode = lazy(() => import('../pages/ExpoMode'));
const Admin = lazy(() => import('../pages/Admin'));
const SurveyRespond = lazy(() => import('../modules/m10/SurveyRespond'));
const NotFound = lazy(() => import('../pages/NotFound'));

export interface ModuleProps { portfolio: Portfolio; module: ModuleMeta; }

const MODULES: Record<string, LazyExoticComponent<ComponentType<ModuleProps>>> = {
  'popular-inventions': lazy(() => import('../modules/m09/Inventions')),
  'internet-survey': lazy(() => import('../modules/m10/Survey')),
  'university-2050': lazy(() => import('../modules/m11/University')),
  rescuebot: lazy(() => import('../modules/m12/RescueBot')),
  'smart-city': lazy(() => import('../modules/m13/SmartCity')),
  'learning-journey': lazy(() => import('../modules/m14/Journey')),
  'technology-timeline': lazy(() => import('../modules/m15/Timeline')),
  'smart-homes': lazy(() => import('../modules/m16/Fishbone')),
};

function ModuleRoute({ slug }: { slug: string }) {
  const { data, error, loading } = usePortfolio();
  if (loading) return <Loading label="Opening exhibit" />;
  if (error || !data) return <ContentErrorView message={error ?? 'Unknown error'} />;
  const meta = data.modules.find((m) => m.slug === slug);
  const Comp = MODULES[slug];
  if (!meta || !Comp) return <NotFound />;
  return (
    <ErrorBoundary label={`Module ${meta.number}`} key={slug}>
      <Comp portfolio={data} module={meta} />
    </ErrorBoundary>
  );
}

export function App() {
  const route = useRoute();
  const [intro, setIntro] = useState(shouldShowIntro);
  const endIntro = useCallback(() => { markIntroSeen(); setIntro(false); }, []);

  useEffect(() => {
    if (!route.anchor) window.scrollTo({ top: 0, behavior: 'auto' });
    else requestAnimationFrame(() => document.getElementById(route.anchor)?.scrollIntoView());
  }, [route.path, route.anchor]);

  const [first, second] = route.parts;
  const bare = first === 'expo' || first === 'survey'; // full-screen experiences without site chrome

  let page;
  switch (first) {
    case undefined: page = <Home />; break;
    case 'exhibition': page = <Exhibition />; break;
    case 'projects': page = second ? <ModuleRoute slug={second} /> : <Projects />; break;
    case 'lab': page = <Lab />; break;
    case 'about': page = <About />; break;
    case 'resources': page = <Resources />; break;
    case 'expo': page = <ExpoMode route={route} />; break;
    case 'admin': page = <Admin />; break;
    case 'survey': page = <SurveyRespond />; break;
    default: page = <NotFound />;
  }

  return (
    <>
      {intro && <Intro onDone={endIntro} />}
      {!bare && <Header route={route} />}
      <main id="main" className={bare ? 'main--bare' : 'page'} tabIndex={-1}>
        <ErrorBoundary label="This page">
          <Suspense fallback={<Loading />}>{page}</Suspense>
        </ErrorBoundary>
      </main>
      {!bare && <Footer />}
      <NetworkPill />
      <Toaster />
    </>
  );
}
