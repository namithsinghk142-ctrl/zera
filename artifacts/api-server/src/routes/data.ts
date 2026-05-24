import { Router } from "express";
import { db } from "@workspace/db";
import {
  playlists,
  playlistSongs,
  likedSongs,
  recentlyPlayed,
  songStats,
} from "@workspace/db/schema";
import { eq, and, desc } from "drizzle-orm";

const router = Router();

router.get("/state", async (req, res) => {
  const [pls, plSongs, liked, recent, stats] = await Promise.all([
    db.select().from(playlists).orderBy(playlists.createdAt),
    db.select().from(playlistSongs),
    db.select().from(likedSongs),
    db.select().from(recentlyPlayed).orderBy(desc(recentlyPlayed.playedAt)).limit(50),
    db.select().from(songStats),
  ]);

  const recentlyPlayedIds: number[] = [];
  const seen = new Set<number>();
  for (const r of recent) {
    if (!seen.has(r.songId)) {
      seen.add(r.songId);
      recentlyPlayedIds.push(r.songId);
    }
  }

  res.json({
    playlists: pls,
    playlistSongs: plSongs,
    likedSongIds: liked.map((l) => l.songId),
    recentlyPlayedIds,
    songStats: stats,
  });
});

router.post("/playlists", async (req, res) => {
  const { name, description = "" } = req.body as { name: string; description?: string };
  if (!name?.trim()) {
    res.status(400).json({ error: "name is required" });
    return;
  }
  const [row] = await db
    .insert(playlists)
    .values({ name: name.trim(), description })
    .returning();
  res.json(row);
});

router.delete("/playlists/:id", async (req, res) => {
  const id = Number(req.params.id);
  await db.delete(playlists).where(eq(playlists.id, id));
  res.json({ ok: true });
});

router.post("/playlists/:id/songs", async (req, res) => {
  const playlistId = Number(req.params.id);
  const { songId } = req.body as { songId: number };
  const existing = await db
    .select()
    .from(playlistSongs)
    .where(and(eq(playlistSongs.playlistId, playlistId), eq(playlistSongs.songId, songId)));
  if (existing.length > 0) {
    res.json({ ok: true, duplicate: true });
    return;
  }
  await db.insert(playlistSongs).values({ playlistId, songId });
  res.json({ ok: true });
});

router.delete("/playlists/:id/songs/:songId", async (req, res) => {
  const playlistId = Number(req.params.id);
  const songId = Number(req.params.songId);
  await db
    .delete(playlistSongs)
    .where(and(eq(playlistSongs.playlistId, playlistId), eq(playlistSongs.songId, songId)));
  res.json({ ok: true });
});

router.post("/songs/:id/like", async (req, res) => {
  const songId = Number(req.params.id);
  const existing = await db.select().from(likedSongs).where(eq(likedSongs.songId, songId));
  if (existing.length > 0) {
    await db.delete(likedSongs).where(eq(likedSongs.songId, songId));
    res.json({ liked: false });
  } else {
    await db.insert(likedSongs).values({ songId }).onConflictDoNothing();
    res.json({ liked: true });
  }
});

router.post("/songs/:id/play", async (req, res) => {
  const songId = Number(req.params.id);
  try {
    const existing = await db.select().from(songStats).where(eq(songStats.songId, songId));
    if (existing.length === 0) {
      await db.insert(songStats).values({ songId, playCount: 1, dailyPlays: 1 }).onConflictDoNothing();
    } else {
      await db
        .update(songStats)
        .set({
          playCount: existing[0].playCount + 1,
          dailyPlays: existing[0].dailyPlays + 1,
        })
        .where(eq(songStats.songId, songId));
    }
    await db.insert(recentlyPlayed).values({ songId });
  } catch {
  }
  res.json({ ok: true });
});

export default router;
