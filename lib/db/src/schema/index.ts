import { pgTable, serial, text, integer, timestamp, jsonb, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const playlists = pgTable("playlists", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  userId: integer("user_id").notNull().default(1),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const playlistSongs = pgTable("playlist_songs", {
  id: serial("id").primaryKey(),
  playlistId: integer("playlist_id").notNull().references(() => playlists.id, { onDelete: "cascade" }),
  songId: integer("song_id").notNull(),
  addedAt: timestamp("added_at").notNull().defaultNow(),
});

export const likedSongs = pgTable("liked_songs", {
  songId: integer("song_id").primaryKey(),
  likedAt: timestamp("liked_at").notNull().defaultNow(),
});

export const recentlyPlayed = pgTable("recently_played", {
  id: serial("id").primaryKey(),
  songId: integer("song_id").notNull(),
  playedAt: timestamp("played_at").notNull().defaultNow(),
});

export const songStats = pgTable("song_stats", {
  songId: integer("song_id").primaryKey(),
  playCount: integer("play_count").notNull().default(0),
  dailyPlays: integer("daily_plays").notNull().default(0),
});

export const userData = pgTable("user_data", {
  sessionKey: text("session_key").primaryKey(),
  profile: jsonb("profile").default({}).notNull(),
  likedExtTracks: jsonb("liked_ext_tracks").default([]).notNull(),
  extPlaylists: jsonb("ext_playlists").default({}).notNull(),
  volume: real("volume").default(1).notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertPlaylistSchema = createInsertSchema(playlists).omit({ id: true, createdAt: true });
export type InsertPlaylist = z.infer<typeof insertPlaylistSchema>;
export type Playlist = typeof playlists.$inferSelect;
