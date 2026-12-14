import { lazy, Suspense } from 'react';
import './styles/public-mobile-nav.css';

const SiteHomePage = lazy(() =>
  import('./pages/SiteHomePage').then((m) => ({ default: m.SiteHomePage }))
);
const SiteAboutPage = lazy(() =>
  import('./pages/SiteAboutPage').then((m) => ({ default: m.SiteAboutPage }))
);
const SiteServicesPage = lazy(() =>
  import('./pages/SiteServicesPage').then((m) => ({ default: m.SiteServicesPage }))
);
const SiteTrackingPage = lazy(() =>
  import('./pages/SiteTrackingPage').then((m) => ({ default: m.SiteTrackingPage }))
);
const SiteBlogPage = lazy(() =>
  import('./pages/SiteBlogPage').then((m) => ({ default: m.SiteBlogPage }))
);
const SiteContactPage = lazy(() =>
  import('./pages/SiteContactPage').then((m) => ({ default: m.SiteContactPage }))
);
const AdminShell = lazy(() => import('./pages/AdminShell'));

type RouteKey = 'home' | 'about' | 'service' | 'tracking' | 'blog' | 'contact' | 'admin';

function resolveRoute(pathname: string): RouteKey {
  const path = pathname.toLowerCase().replace(/\/+$/, '') || '/';
  if (path === '/admin' || path.startsWith('/admin/')) return 'admin';
  if (path === '/about' || path === '/about.html') return 'about';
  if (
    path === '/service' ||
    path === '/service.html' ||
    path === '/services' ||
    path === '/single-service' ||
    path.startsWith('/single-service/')
  ) {
    return 'service';
  }
  if (path === '/tracking' || path === '/tracking.html') return 'tracking';
  if (path === '/blog' || path === '/blog.html' || path === '/post' || path.startsWith('/post/')) {
    return 'blog';
  }
  if (path === '/contact' || path === '/contact.html') return 'contact';
  return 'home';
}

export default function App() {
  const route = resolveRoute(typeof window !== 'undefined' ? window.location.pathname : '/');

  let view;
  switch (route) {
    case 'admin':
      view = <AdminShell />;
      break;
    case 'about':
      view = <SiteAboutPage />;
      break;
    case 'service':
      view = <SiteServicesPage />;
      break;
    case 'tracking':
      view = <SiteTrackingPage />;
      break;
    case 'blog':
      view = <SiteBlogPage />;
      break;
    case 'contact':
      view = <SiteContactPage />;
      break;
    case 'home':
    default:
      view = <SiteHomePage />;
      break;
  }

  return <Suspense fallback={null}>{view}</Suspense>;
}
