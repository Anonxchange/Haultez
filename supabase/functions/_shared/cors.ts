export function getCorsHeaders(req: Request, allowWildcard = false): Record<string, string> {
  const headers: Record<string, string> = {
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
  };

  if (allowWildcard) {
    headers['Access-Control-Allow-Origin'] = '*';
    return headers;
  }

  const origin = req.headers.get('Origin') || '';
  let allowedOrigin = '';
  if (origin) {
    try {
      const parsed = new URL(origin);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        allowedOrigin = parsed.origin;
      }
    } catch {
      allowedOrigin = '';
    }
  }

  if (allowedOrigin) {
    headers['Access-Control-Allow-Origin'] = allowedOrigin;
    headers['Vary'] = 'Origin';
  }

  return headers;
}
