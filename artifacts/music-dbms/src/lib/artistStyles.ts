export interface ArtistStyle {
  grad: string;
  glow: string;
}

const ALBUM_ART: Record<number, string> = {
  1: 'https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/e8/43/5f/e8435ffa-b6b9-b171-40ab-4ff3959ab661/886443919266.jpg/600x600bb.jpg',
  2: 'https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/2b/b9/fe/2bb9fef5-d7f3-8345-25a9-db0e79fde4e4/20UMGIM11048.rgb.jpg/600x600bb.jpg',
  3: 'https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/f4/5b/73/f45b735a-8d7a-9713-b217-0f8e1593c28b/794043201943.jpg/600x600bb.jpg',
  4: 'https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/06/dc/c7/06dcc74b-3381-539b-58c1-6a85628d6180/5059805178846_cover.jpg/600x600bb.jpg',
  5: 'https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/c1/2d/fe/c12dfe8f-cdf6-e179-d69a-8ec35f760266/00602537248681.rgb.jpg/600x600bb.jpg',
};

export const ARTIST_STYLES: Record<number, ArtistStyle> = {
  1: { grad: 'linear-gradient(135deg,#00D4FF,#8B2BE2)', glow: 'rgba(0,212,255,.38)' },
  2: { grad: 'linear-gradient(135deg,#ff0055,#8B2BE2)', glow: 'rgba(255,0,85,.38)' },
  3: { grad: 'linear-gradient(135deg,#00a8ff,#00ff66)', glow: 'rgba(0,168,255,.38)' },
  4: { grad: 'linear-gradient(135deg,#ff6b9d,#ffb800)', glow: 'rgba(255,107,157,.38)' },
  5: { grad: 'linear-gradient(135deg,#1a1a1a,#00D4FF)', glow: 'rgba(139,43,226,.38)' },
};

export const PLAYLIST_STYLES = [
  { grad: 'linear-gradient(135deg,#8B2BE2,#00D4FF)' },
  { grad: 'linear-gradient(135deg,#ff6b9d,#ffb800)' },
  { grad: 'linear-gradient(135deg,#00D4FF,#00ff66)' },
  { grad: 'linear-gradient(135deg,#ff0055,#ffb800)' },
];

export function getArtistStyle(albumId: number): ArtistStyle {
  return ARTIST_STYLES[albumId] ?? ARTIST_STYLES[1];
}

export function getAlbumArt(albumId: number): string {
  return ALBUM_ART[albumId] ?? '';
}

export function fmtDur(secs: number): string {
  return `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
}

export function fmtPlays(n: number): string {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'M';
  if (n >= 1_000) return Math.round(n / 1_000) + 'K';
  return String(n);
}
