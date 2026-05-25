import { Router } from "express";
import { db } from "@workspace/db";
import { userData } from "@workspace/db/schema";
import { eq } from "drizzle-orm";

const router = Router();

router.get("/user/:key", async (req, res) => {
  const key = req.params.key;
  const rows = await db.select().from(userData).where(eq(userData.sessionKey, key));
  if (rows.length === 0) {
    res.json({ exists: false });
    return;
  }
  const row = rows[0];
  res.json({
    exists: true,
    profile: row.profile,
    likedExtTracks: row.likedExtTracks,
    extPlaylists: row.extPlaylists,
    volume: row.volume,
  });
});

router.put("/user/:key", async (req, res) => {
  const key = req.params.key;
  const { profile, likedExtTracks, extPlaylists, volume } = req.body as {
    profile?: object;
    likedExtTracks?: object[];
    extPlaylists?: Record<string, object[]>;
    volume?: number;
  };

  await db
    .insert(userData)
    .values({
      sessionKey: key,
      profile: profile ?? {},
      likedExtTracks: likedExtTracks ?? [],
      extPlaylists: extPlaylists ?? {},
      volume: volume ?? 1,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: userData.sessionKey,
      set: {
        ...(profile !== undefined && { profile }),
        ...(likedExtTracks !== undefined && { likedExtTracks }),
        ...(extPlaylists !== undefined && { extPlaylists }),
        ...(volume !== undefined && { volume }),
        updatedAt: new Date(),
      },
    });

  res.json({ ok: true });
});

export default router;
