import { vercelHandler } from '../danmu_api/worker.js';

// Vercel modern function entry: rewrites send every path here with __path,
// restore the original URL so the danmu router sees the token path unchanged.
export default async function handler(req, res) {
  const host = req.headers.host || 'localhost';
  const u = new URL(req.url, `https://${host}`);
  const p = u.searchParams.get('__path');
  if (p !== null) {
    u.searchParams.delete('__path');
    const qs = u.searchParams.toString();
    req.url = `https://${host}/${p}${qs ? `?${qs}` : ''}`;
  } else if (!/^https?:\/\//.test(req.url)) {
    req.url = `https://${host}${req.url}`;
  }
  return vercelHandler(req, res);
}
