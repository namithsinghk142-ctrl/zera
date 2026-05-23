export interface ArtistStyle {
  grad: string;
  e: string;
  glow: string;
}

export const ARTIST_STYLES: Record<number, ArtistStyle> = {
  1: { grad: 'linear-gradient(135deg,#00f0ff,#7000ff)', e: '🤖', glow: 'rgba(0,240,255,.38)' },
  2: { grad: 'linear-gradient(135deg,#ff0055,#7000ff)', e: '🌙', glow: 'rgba(255,0,85,.38)' },
  3: { grad: 'linear-gradient(135deg,#00a8ff,#00ff66)', e: '🎼', glow: 'rgba(0,168,255,.38)' },
  4: { grad: 'linear-gradient(135deg,#ff6b9d,#ffb800)', e: '☕', glow: 'rgba(255,107,157,.38)' },
  5: { grad: 'linear-gradient(135deg,#4a0080,#00f0ff)', e: '🏎️', glow: 'rgba(112,0,255,.38)' },
};

export const PLAYLIST_STYLES = [
  { grad: 'linear-gradient(135deg,#7000ff,#00f0ff)', e: '🌃' },
  { grad: 'linear-gradient(135deg,#ff6b9d,#ffb800)', e: '📖' },
  { grad: 'linear-gradient(135deg,#00f0ff,#00ff66)', e: '🎧' },
  { grad: 'linear-gradient(135deg,#ff0055,#ffb800)', e: '🔥' },
];

export function getArtistStyle(albumId: number): ArtistStyle {
  return ARTIST_STYLES[albumId] ?? ARTIST_STYLES[1];
}

export function fmtDur(secs: number): string {
  return `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
}

export function fmtPlays(n: number): string {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'M';
  if (n >= 1_000) return Math.round(n / 1_000) + 'K';
  return String(n);
}
