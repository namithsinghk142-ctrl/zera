import { useEffect, useRef, useState, useCallback } from 'react';

const PX = 4; // pixels per "game pixel"

const PALETTE: Record<string, string> = {
  D: '#071a3e',
  B: '#1565C0',
  L: '#42A5F5',
  H: '#BBDEFB',
  T: '#FFCC80',
  W: '#FFFFFF',
  E: '#0a0a0a',
  R: '#C62828',
  r: '#EF5350',
  O: '#E65100',
  G: '#F9A825',
};

// 12-wide × 17-tall sprite frames
const FRAMES: string[][] = [
  // Frame 1 — right leg forward
  [
    '..DDDDDD....',
    '.DBBBBBBBD..',
    'DBLHHLBBBD..',
    'DBLLLLBBBD..',
    'DBBBTWEBBD..',
    'DBBTTTBBBD..',
    '.DDBBBBBDDD.',
    '..DBBBBBD...',
    '..DBBBBD....',
    '.DDBBBBD....',
    'DBBBBDD.....',
    'DBBDD.......',
    'RBBDD.......',
    'RrrD........',
    'GGGG........',
    '............',
    '............',
  ],
  // Frame 2 — legs mid
  [
    '..DDDDDD....',
    '.DBBBBBBBD..',
    'DBLHHLBBBD..',
    'DBLLLLBBBD..',
    'DBBBTWEBBD..',
    'DBBTTTBBBD..',
    '.DDBBBBBDDD.',
    '..DBBBBBD...',
    '..DBBBBD....',
    '..DDBBBD....',
    '..DBBBBDD...',
    '..DBBBBBBD..',
    '..RRBBBBDD..',
    '..RrrRRRD...',
    '..GGGG.GGG..',
    '............',
    '............',
  ],
  // Frame 3 — left leg forward
  [
    '..DDDDDD....',
    '.DBBBBBBBD..',
    'DBLHHLBBBD..',
    'DBLLLLBBBD..',
    'DBBBTWEBBD..',
    'DBBTTTBBBD..',
    '.DDBBBBBDDD.',
    '..DBBBBBD...',
    '..DBBBBD....',
    '..DDBBBBD...',
    '...DBBBBBD..',
    '....DBBBBBD.',
    '....RBBBBDD.',
    '....RrrRDD..',
    '....GGGGG...',
    '............',
    '............',
  ],
  // Frame 4 — legs crossing back
  [
    '..DDDDDD....',
    '.DBBBBBBBD..',
    'DBLHHLBBBD..',
    'DBLLLLBBBD..',
    'DBBBTWEBBD..',
    'DBBTTTBBBD..',
    '.DDBBBBBDDD.',
    '..DBBBBBD...',
    '..DBBBBD....',
    '..DDBBBD....',
    '.DBBBBDD....',
    'DBBDD.......',
    'RBBDD.......',
    'RrrD........',
    'GGGG........',
    '............',
    '............',
  ],
];

function drawFrame(ctx: CanvasRenderingContext2D, frame: string[], px: number) {
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  for (let row = 0; row < frame.length; row++) {
    for (let col = 0; col < frame[row].length; col++) {
      const ch = frame[row][col];
      if (ch === '.' || !PALETTE[ch]) continue;
      ctx.fillStyle = PALETTE[ch];
      ctx.fillRect(col * px, row * px, px, px);
    }
  }
}

interface Props { onDone: () => void }

export default function SplashScreen({ onDone }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sonicX = useRef(-80);
  const frameIdx = useRef(0);
  const lastFrameTime = useRef(0);
  const rafRef = useRef<number>(0);
  const [phase, setPhase] = useState<'intro' | 'run' | 'shrink' | 'out'>('intro');
  const phaseRef = useRef<'intro' | 'run' | 'shrink' | 'out'>('intro');
  const shrinkStarted = useRef(false);

  const spriteW = 12 * PX;
  const spriteH = 17 * PX;

  const animate = useCallback((ts: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;

    if (phaseRef.current === 'run') {
      const speed = 5.5;
      sonicX.current += speed;

      // Flip frame every 90ms
      if (ts - lastFrameTime.current > 90) {
        frameIdx.current = (frameIdx.current + 1) % FRAMES.length;
        lastFrameTime.current = ts;
      }

      drawFrame(ctx, FRAMES[frameIdx.current], PX);

      // Start logo shrink when Sonic hits 55% of screen
      if (!shrinkStarted.current && sonicX.current > canvas.width * 0.55) {
        shrinkStarted.current = true;
        phaseRef.current = 'shrink';
        setPhase('shrink');
      }
    }

    if (sonicX.current < canvas.width + spriteW) {
      rafRef.current = requestAnimationFrame(animate);
    } else {
      // Sonic has exited — start fade out
      phaseRef.current = 'out';
      setPhase('out');
      setTimeout(() => onDone(), 500);
    }
  }, [onDone, spriteH, spriteW]);

  // Mount canvas and kick off
  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    drawFrame(ctx, FRAMES[0], PX);

    // Short intro pause then run
    const t = setTimeout(() => {
      phaseRef.current = 'run';
      setPhase('run');
      rafRef.current = requestAnimationFrame(animate);
    }, 900);

    return () => {
      clearTimeout(t);
      cancelAnimationFrame(rafRef.current);
    };
  }, [animate]);

  const sonicStyle: React.CSSProperties = {
    position: 'absolute',
    bottom: 88,
    left: sonicX.current,
    imageRendering: 'pixelated',
    filter: 'drop-shadow(0 0 6px rgba(41,182,246,0.7))',
  };

  return (
    <div className={`splash-screen${phase === 'out' ? ' splash-out' : ''}`}>
      {/* Starfield / scanlines */}
      <div className="splash-scanlines" />

      {/* Ground strip */}
      <div className="splash-ground" />

      {/* Speed lines */}
      {(phase === 'run' || phase === 'shrink') && (
        <div className="speed-lines">
          {[14, 28, 42, 56, 70, 84].map(top => (
            <div key={top} className="speed-line" style={{ top: `${top}%`, animationDelay: `${(top / 14) * 0.07}s` }} />
          ))}
        </div>
      )}

      {/* Sonic canvas — moves with sonicX via RAF re-render trick */}
      <SonicRunner canvasRef={canvasRef} spriteW={spriteW} spriteH={spriteH} sonicX={sonicX} phase={phase} />

      {/* Logo */}
      <div className={`splash-logo-wrap ${phase === 'shrink' ? 'logo-shrink' : phase === 'out' ? 'logo-gone' : ''}`}>
        <img src="/logo.png" alt="logo" className="splash-logo-img" />
        <span className="splash-logo-text">ZERA</span>
      </div>

      {/* Pixel "LOADING" text */}
      <div className={`splash-loading-txt${phase === 'shrink' || phase === 'out' ? ' txt-fade' : ''}`}>
        LOADING<span className="blink-dots">...</span>
      </div>
    </div>
  );
}

// Separate component so it can force re-renders via a ticker
function SonicRunner({ canvasRef, spriteW, spriteH, sonicX, phase }: {
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  spriteW: number; spriteH: number;
  sonicX: React.MutableRefObject<number>;
  phase: string;
}) {
  const [, tick] = useState(0);
  useEffect(() => {
    if (phase !== 'run' && phase !== 'shrink') return;
    const id = setInterval(() => tick(n => n + 1), 16);
    return () => clearInterval(id);
  }, [phase]);

  return (
    <canvas
      ref={canvasRef}
      width={spriteW}
      height={spriteH}
      style={{
        position: 'absolute',
        bottom: 76,
        left: sonicX.current,
        imageRendering: 'pixelated',
        filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.8)) drop-shadow(0 0 6px rgba(41,182,246,0.5))',
        zIndex: 10,
      }}
    />
  );
}
