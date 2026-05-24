import React, { useState, useEffect } from 'react';
import type { ExternalTrack } from '../App';

interface Props {
  onPlayExt: (t: ExternalTrack) => void;
  extTrack: ExternalTrack | null;
}

const COUNTRIES = [
  { code: 'US', flag: '🇺🇸', name: 'USA' },
  { code: 'IN', flag: '🇮🇳', name: 'India' },
  { code: 'GB', flag: '🇬🇧', name: 'UK' },
  { code: 'KR', flag: '🇰🇷', name: 'Korea' },
  { code: 'JP', flag: '🇯🇵', name: 'Japan' },
  { code: 'BR', flag: '🇧🇷', name: 'Brazil' },
  { code: 'MX', flag: '🇲🇽', name: 'Mexico' },
  { code: 'DE', flag: '🇩🇪', name: 'Germany' },
];

const GENRES = [
  { q: 'pop hits 2024', label: 'Pop Hits' },
  { q: 'hip hop rap 2024', label: 'Hip-Hop' },
  { q: 'bollywood 2024', label: 'Bollywood' },
  { q: 'k-pop 2024', label: 'K-Pop' },
  { q: 'electronic edm 2024', label: 'EDM' },
  { q: 'indie alternative 2024', label: 'Indie' },
  { q: 'latin reggaeton 2024', label: 'Latin' },
  { q: 'rnb soul 2024', label: 'R&B' },
];

function fmtMs(ms: number) {
  const s = Math.round(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export default function ExplorePage({ onPlayExt, extTrack }: Props) {
  const [country, setCountry]  = useState('US');
  const [genre, setGenre]      = useState(GENRES[0]);
  const [results, setResults]  = useState<ExternalTrack[]>([]);
  const [loading, setLoading]  = useState(false);

  useEffect(() => {
    setLoading(true);
    setResults([]);
    const url = `https://itunes.apple.com/search?term=${encodeURIComponent(genre.q)}&entity=song&media=music&limit=20&country=${country}`;
    fetch(url, { signal: AbortSignal.timeout(8000) })
      .then(r => r.json())
      .then((data: {
        results?: Array<{
          trackId: number; trackName: string; artistName: string;
          collectionName: string; artworkUrl100: string;
          previewUrl?: string; trackTimeMillis: number; primaryGenreName: string;
        }>;
      }) => {
        setResults((data.results ?? []).map(t => ({
          id: t.trackId,
          title: t.trackName,
          artist: t.artistName,
          album: t.collectionName,
          artwork: t.artworkUrl100?.replace('100x100bb', '400x400bb'),
          preview_url: t.previewUrl ?? null,
          duration_ms: t.trackTimeMillis,
          genre: t.primaryGenreName,
        })));
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [country, genre]);

  return (
    <div className="page">
      <div className="sec-title mb12">Explore by Country</div>
      <div className="chips mb20">
        {COUNTRIES.map(c => (
          <button key={c.code} className={`chip${country === c.code ? ' on' : ''}`} onClick={() => setCountry(c.code)}>
            {c.flag} {c.name}
          </button>
        ))}
      </div>

      <div className="sec-title mb12">Genre</div>
      <div className="chips mb20">
        {GENRES.map(g => (
          <button key={g.q} className={`chip${genre.q === g.q ? ' on' : ''}`} onClick={() => setGenre(g)}>
            {g.label}
          </button>
        ))}
      </div>

      {loading && (
        <div style={{ display: 'flex', gap: 14, overflow: 'hidden' }}>
          {Array(6).fill(null).map((_, i) => (
            <div key={i} style={{ flexShrink: 0, width: 146 }}>
              <div style={{ width: 146, height: 146, borderRadius: 16, background: 'rgba(255,255,255,.05)', animation: 'shimmer 1.4s infinite' }} />
              <div style={{ height: 10, borderRadius: 4, background: 'rgba(255,255,255,.05)', marginTop: 10, width: '80%', animation: 'shimmer 1.4s infinite' }} />
            </div>
          ))}
        </div>
      )}

      {!loading && results.length > 0 && (
        <>
          <div className="sec-title mb12">
            {COUNTRIES.find(c => c.code === country)?.flag} Top {genre.label} · {COUNTRIES.find(c => c.code === country)?.name}
          </div>

          <div className="recs-row mb20">
            {results.slice(0, 8).map(t => (
              <div key={t.id} className="rec-card" onClick={() => t.preview_url && onPlayExt(t)}>
                <div className="rec-art">
                  <img src={t.artwork} alt="" style={{ width: 146, height: 146, objectFit: 'cover', borderRadius: 16, display: 'block' }} loading="lazy" />
                  {t.preview_url && <div className="rec-overlay"><button className="rec-overlay-btn"><svg width="18" height="18" viewBox="0 0 24 24" fill="white"><polygon points="5 3 19 12 5 21 5 3"/></svg></button></div>}
                </div>
                <div className="rec-title">{t.title}</div>
                <div className="rec-meta">{t.artist}</div>
              </div>
            ))}
          </div>

          <div className="gc" style={{ padding: '6px' }}>
            <div className="song-list">
              {results.map((t, i) => {
                const playing = extTrack?.id === t.id;
                return (
                  <div key={t.id} className={`sr${playing ? ' playing' : ''}${!t.preview_url ? ' sr-dim' : ''}`} onClick={() => t.preview_url && onPlayExt(t)}>
                    <div className="sr-num">{playing ? <svg width="12" height="12" viewBox="0 0 24 24" fill="var(--cyan)"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg> : i + 1}</div>
                    <img src={t.artwork} alt="" style={{ width: 40, height: 40, borderRadius: 8, objectFit: 'cover', flexShrink: 0 }} loading="lazy" />
                    <div className="sr-info">
                      <div className="sr-title">{t.title}</div>
                      <div className="sr-artist">{t.artist}</div>
                    </div>
                    <div className="sr-genre">{t.genre}</div>
                    <div className="sr-dur">{t.preview_url ? '▶ 30s' : fmtMs(t.duration_ms)}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
