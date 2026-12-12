import { lazy, Suspense } from 'react';
import { SiteAboutPage } from './pages/SiteAboutPage';
import { SiteBlogPage } from './pages/SiteBlogPage';
import { SiteContactPage } from './pages/SiteContactPage';
import { SiteHomePage } from './pages/SiteHomePage';
import { SiteServicesPage } from './pages/SiteServicesPage';
import { SiteTrackingPage } from './pages/SiteTrackingPage';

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

  switch (route) {
    case 'admin':
      return (
        <Suspense fallback={<div style={{ padding: 24, fontFamily: 'sans-serif' }}>Loading Operations Admin...</div>}>
          <AdminShell />
        </Suspense>
      );
    case 'about':
      return <SiteAboutPage />;
    case 'service':
      return <SiteServicesPage />;
    case 'tracking':
      return <SiteTrackingPage />;
    case 'blog':
      return <SiteBlogPage />;
    case 'contact':
      return <SiteContactPage />;
    case 'home':
    default:
      return <SiteHomePage />;
  }
}
