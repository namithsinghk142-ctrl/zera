import { Router } from "express";
import type { Request, Response } from "express";

const router = Router();

router.get("/preview", async (req: Request, res: Response) => {
  const q = req.query.q as string;
  if (!q) {
    res.status(400).json({ error: "Missing q param" });
    return;
  }
  try {
    const url = `https://api.deezer.com/search?q=${encodeURIComponent(q)}&limit=1`;
    const r = await fetch(url, { signal: AbortSignal.timeout(6000) });
    const data = await r.json() as { data?: Array<{ title: string; preview: string; artist: { name: string } }> };
    const track = data.data?.[0];
    if (track?.preview) {
      res.json({ preview: track.preview, title: track.title, artist: track.artist.name });
    } else {
      res.json({ preview: null });
    }
  } catch (e) {
    res.json({ preview: null });
  }
});

export default router;
