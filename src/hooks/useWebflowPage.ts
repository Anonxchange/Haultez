import { useEffect } from 'react';

export interface WebflowPageConfig {
  pageKey: 'home' | 'about' | 'service' | 'tracking' | 'blog' | 'contact';
  wfPage: string;
  title: string;
  description?: string;
  hasExtraChunk?: boolean;
}

declare global {
  interface Window {
    Webflow?: {
      push?: (fn: () => void) => void;
      ready?: () => void;
      require?: (module: string) => unknown;
    };
    gsap?: {
      registerPlugin?: (...plugins: unknown[]) => void;
    };
    ScrollTrigger?: {
      refresh?: (safe?: boolean) => void;
    };
    SplitText?: unknown;
  }
}

const scriptPromises = new Map<string, Promise<void>>();

function loadScriptOnce(src: string): Promise<void> {
  const existingPromise = scriptPromises.get(src);
  if (existingPromise) {
    return existingPromise;
  }

  const promise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[data-wf-src="${src}"]`);
    if (existing?.dataset.wfLoaded === 'true') {
      resolve();
      return;
    }

    const script = existing || document.createElement('script');
    if (!existing) {
      script.src = src;
      script.async = false;
      script.setAttribute('data-wf-src', src);
      document.body.appendChild(script);
    }

    script.addEventListener(
      'load',
      () => {
        script.dataset.wfLoaded = 'true';
        resolve();
      },
      { once: true }
    );
    script.addEventListener(
      'error',
      () => {
        scriptPromises.delete(src);
        reject(new Error(`Failed to load ${src}`));
      },
      { once: true }
    );
  });

  scriptPromises.set(src, promise);
  return promise;
}

function ensureStylesheet(id: string, href: string): void {
  let link = document.getElementById(id) as HTMLLinkElement | null;
  if (!link) {
    link = document.createElement('link');
    link.id = id;
    link.rel = 'stylesheet';
    link.href = href;
    document.head.appendChild(link);
  } else if (link.getAttribute('href') !== href) {
    link.setAttribute('href', href);
  }
}

function setMetaTag(selector: string, content: string): void {
  const el = document.querySelector<HTMLMetaElement>(selector);
  if (el) {
    el.setAttribute('content', content);
  }
}

export function useWebflowPage({
  pageKey,
  wfPage,
  title,
  description,
  hasExtraChunk = true,
}: WebflowPageConfig): void {
  useEffect(() => {
    let cancelled = false;

    document.title = title;
    setMetaTag('meta[property="og:title"]', title);
    if (description) {
      setMetaTag('meta[name="description"]', description);
      setMetaTag('meta[property="og:description"]', description);
    }

    const root = document.documentElement;
    root.setAttribute('data-wf-domain', 'haultrex.com');
    root.setAttribute('data-wf-page', wfPage);
    root.setAttribute('data-wf-site', '6a6fdd074132cd686605e2db');
    if (!root.classList.contains('w-mod-js')) {
      root.classList.add('w-mod-js');
    }
    if ('ontouchstart' in window && !root.classList.contains('w-mod-touch')) {
      root.classList.add('w-mod-touch');
    }

    ensureStylesheet('wf-base-css', '/assets/webflow/css/haultrex-base.css');
    ensureStylesheet('wf-page-css', `/assets/webflow/css/page-${pageKey}.css`);

    // GSAP, SplitText, and ScrollTrigger MUST finish loading before webflow-core and ix3-*
    // so Webflow IX3 detects window.gsap and window.ScrollTrigger during initialization.
    const scripts = [
      '/assets/webflow/js/lenis.js',
      '/assets/webflow/js/jquery.js',
      '/assets/webflow/js/gsap.js',
      '/assets/webflow/js/splittext.js',
      '/assets/webflow/js/scrolltrigger.js',
      '/assets/webflow/js/webflow-core.js',
      ...(hasExtraChunk ? ['/assets/webflow/js/webflow-extra.js'] : []),
      `/assets/webflow/js/ix3-${pageKey}.js`,
      '/assets/webflow/js/behaviors.js',
    ];

    const refreshScrollTriggers = () => {
      if (cancelled) return;
      try {
        window.ScrollTrigger?.refresh?.();
      } catch {
        // Ignore if ScrollTrigger is not loaded
      }
    };

    const onIx3Ready = () => {
      requestAnimationFrame(() => {
        refreshScrollTriggers();
      });
    };

    window.addEventListener('__wf_ix3_ready', onIx3Ready);

    void (async () => {
      for (const src of scripts) {
        if (cancelled) return;
        try {
          await loadScriptOnce(src);
        } catch (err) {
          console.warn(err);
        }
        if (src.endsWith('/scrolltrigger.js') && window.gsap?.registerPlugin) {
          const plugins = [window.ScrollTrigger, window.SplitText].filter(Boolean);
          if (plugins.length > 0) {
            try {
              window.gsap.registerPlugin(...plugins);
            } catch {
              // Ignore plugin registration warnings
            }
          }
        }
      }

      if (!cancelled && window.Webflow?.ready) {
        try {
          window.Webflow.ready();
        } catch {
          // Ignore if Webflow already initialized
        }
      }

      if (!cancelled) {
        setTimeout(refreshScrollTriggers, 150);
        setTimeout(refreshScrollTriggers, 600);
      }
    })();

    return () => {
      cancelled = true;
      window.removeEventListener('__wf_ix3_ready', onIx3Ready);
    };
  }, [pageKey, wfPage, title, description, hasExtraChunk]);
}
