import { Router } from "express";
import type { Request, Response } from "express";

const router = Router();

router.get("/search", async (req: Request, res: Response) => {
  const q = req.query.q as string;
  const country = (req.query.country as string) || "US";
  const limit = Math.min(Number(req.query.limit) || 20, 50);
  if (!q || q.trim().length < 1) { res.json({ results: [] }); return; }

  try {
    const url = `https://itunes.apple.com/search?term=${encodeURIComponent(q)}&entity=song&media=music&limit=${limit}&country=${country}`;
    const r = await fetch(url, { signal: AbortSignal.timeout(8000) });
    const data = await r.json() as {
      results?: Array<{
        trackId: number;
        trackName: string;
        artistName: string;
        collectionName: string;
        artworkUrl100: string;
        previewUrl?: string;
        trackTimeMillis: number;
        primaryGenreName: string;
        country: string;
      }>;
    };
    const results = (data.results ?? []).map(t => ({
      id: t.trackId,
      title: t.trackName,
      artist: t.artistName,
      album: t.collectionName,
      artwork: t.artworkUrl100?.replace("100x100bb", "400x400bb"),
      preview_url: t.previewUrl
        ? `/api/audio?url=${encodeURIComponent(t.previewUrl)}`
        : null,
      duration_ms: t.trackTimeMillis,
      genre: t.primaryGenreName,
    }));
    res.json({ results });
  } catch (e) {
    res.json({ results: [] });
  }
});

export default router;
