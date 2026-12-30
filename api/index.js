import { handleRequestWithTrace } from '../danmu_api/worker.js';

// Vercel modern function entry: rewrites send every path here with __path,
// restore the original URL so the danmu router sees the token path unchanged.
//
// Do NOT use worker.js vercelHandler: it rebuilds the body with
// JSON.stringify(req.body) while keeping the original Content-Type, so a
// form-urlencoded POST (FongMi / 蜂蜜影视 danmu search) arrives as JSON text
// labelled as form data, the name field parses to null, and search silently
// returns []. Read the raw body bytes and pass them through untouched instead.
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

  const clientIp = req.headers['x-forwarded-for'] || req.connection?.remoteAddress || 'unknown';

  let body;
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    const chunks = [];
    for await (const chunk of req) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    }
    if (chunks.length) body = Buffer.concat(chunks);
  }

  const headers = { ...req.headers };
  delete headers['content-length'];

  const cfReq = new Request(req.url, {
    method: req.method,
    headers,
    body,
  });

  const response = await handleRequestWithTrace(cfReq, process.env, 'vercel', clientIp);

  res.status(response.status);
  response.headers.forEach((value, key) => res.setHeader(key, value));
  const text = await response.text();
  res.send(text);
}
