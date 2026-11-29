import app from '../server/src/app.js';

export function normalizeVercelUrl(rawUrl = '/') {
  const parsed = new URL(rawUrl, 'http://localhost');
  const rewrittenPath = parsed.searchParams.get('__path');
  if (rewrittenPath !== null) {
    parsed.searchParams.delete('__path');
    if (parsed.pathname === '/api' || parsed.pathname === '/api/index' || parsed.pathname === '/api/index.mjs') {
      parsed.pathname = `/api/${rewrittenPath.replace(/^\/+/, '')}`;
    }
  }
  const qs = parsed.searchParams.toString();
  return `${parsed.pathname}${qs ? `?${qs}` : ''}`;
}

export default function handler(req, res) {
  req.url = normalizeVercelUrl(req.url);
  return app(req, res);
}
