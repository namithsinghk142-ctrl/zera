import { Router } from "express";
import type { Request, Response } from "express";
import { Readable } from "stream";

const router = Router();

const ALLOWED_HOSTS = [
  'www.soundhelix.com',
  'audio-ssl.itunes.apple.com',
  'assets.mixkit.co',
  'cdn.pixabay.com',
  'files.freemusicarchive.org',
  'incompetech.com',
  'www.bensound.com',
  'storage.googleapis.com',
  'ia800203.us.archive.org',
  'archive.org',
];

router.get("/audio", async (req: Request, res: Response) => {
  const rawUrl = req.query.url as string;
  if (!rawUrl) {
    res.status(400).json({ error: "Missing url param" });
    return;
  }
  let url: string;
  try {
    url = decodeURIComponent(rawUrl);
    const { hostname } = new URL(url);
    if (!ALLOWED_HOSTS.includes(hostname)) {
      res.status(403).json({ error: "Host not allowed" });
      return;
    }
  } catch {
    res.status(400).json({ error: "Invalid url" });
    return;
  }

  try {
    const upstream = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; SonicBase/1.0)',
        'Range': req.headers.range || '',
      },
      signal: AbortSignal.timeout(15000),
    });

    res.setHeader('Content-Type', upstream.headers.get('content-type') || 'audio/mpeg');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.setHeader('Accept-Ranges', 'bytes');

    const contentLength = upstream.headers.get('content-length');
    if (contentLength) res.setHeader('Content-Length', contentLength);
    if (upstream.status === 206) res.status(206);

    res.setHeader('Content-Range', upstream.headers.get('content-range') || '');

    if (!upstream.body) { res.status(502).end(); return; }

    Readable.fromWeb(upstream.body as import('stream/web').ReadableStream).pipe(res);
  } catch (e) {
    if (!res.headersSent) res.status(502).json({ error: "Upstream fetch failed" });
  }
});

export default router;
