import { type FC, useEffect, useRef } from 'react';

interface LcdDisplayProps {
  lines: [string, string, string];
  showGrid: boolean;
  isSleeping: boolean;
  isBooting: boolean;
  isOff: boolean;
}

// ─── Grille physique LCD ──────────────────────────────────────────────────────
const COLS = 96;          // colonnes de pixels LCD
const ROWS = 32;          // lignes de pixels LCD
const DOT  = 6;           // pixels canvas par pixel LCD
const GAP  = 1;           // espace inter-pixels (px canvas)
const DRAW = DOT - GAP;   // taille dessinée de chaque dot (5 px)
const RX   = 0.75;        // border-radius (~15 % de 5 px)

const BASE_WIDTH  = COLS * DOT;  // 576
const BASE_HEIGHT = ROWS * DOT;  // 192

// ─── Mise en page du texte ────────────────────────────────────────────────────
const CHAR_W          = 5;
const CHAR_H          = 7;
const CHAR_COL_STRIDE = 6;   // 5 px char + 1 px gap
const CHARS_PER_ROW   = 16;
// Y de début (pixels LCD) pour chaque rangée de texte
// 2 + 7 + 2 + 7 + 2 + 7 + 5 = 32 ✓
const ROW_Y: readonly number[] = [2, 11, 20];

// ─── Couleurs ─────────────────────────────────────────────────────────────────
const COLOR_OFF        = '#d8f040';
const COLOR_ON         = '#0d1245';
const COLOR_OFF_SLEEP  = '#6a7832';
const COLOR_ON_SLEEP   = '#424870';

// ─── Police 5×7 dot-matrix ────────────────────────────────────────────────────
// 7 rangées × 5 bits, bit 4 (0x10) = pixel le plus à gauche
const FONT: Record<string, readonly number[]> = {
  ' ': [0x00,0x00,0x00,0x00,0x00,0x00,0x00],
  '!': [0x04,0x04,0x04,0x04,0x04,0x00,0x04],
  '"': [0x0A,0x0A,0x00,0x00,0x00,0x00,0x00],
  '#': [0x0A,0x1F,0x0A,0x0A,0x1F,0x0A,0x00],
  '%': [0x18,0x19,0x02,0x04,0x08,0x13,0x03],
  '&': [0x0C,0x12,0x14,0x08,0x15,0x12,0x0D],
  '(': [0x02,0x04,0x08,0x08,0x08,0x04,0x02],
  ')': [0x08,0x04,0x02,0x02,0x02,0x04,0x08],
  '*': [0x00,0x15,0x0E,0x1F,0x0E,0x15,0x00],
  '+': [0x00,0x04,0x04,0x1F,0x04,0x04,0x00],
  ',': [0x00,0x00,0x00,0x00,0x06,0x04,0x08],
  '-': [0x00,0x00,0x00,0x1F,0x00,0x00,0x00],
  '.': [0x00,0x00,0x00,0x00,0x00,0x0C,0x0C],
  '/': [0x01,0x01,0x02,0x04,0x08,0x10,0x10],
  '0': [0x0E,0x11,0x13,0x15,0x19,0x11,0x0E],
  '1': [0x04,0x0C,0x04,0x04,0x04,0x04,0x0E],
  '2': [0x0E,0x11,0x01,0x02,0x04,0x08,0x1F],
  '3': [0x1F,0x02,0x04,0x02,0x01,0x11,0x0E],
  '4': [0x02,0x06,0x0A,0x12,0x1F,0x02,0x02],
  '5': [0x1F,0x10,0x1E,0x01,0x01,0x11,0x0E],
  '6': [0x06,0x08,0x10,0x1E,0x11,0x11,0x0E],
  '7': [0x1F,0x01,0x02,0x04,0x08,0x08,0x08],
  '8': [0x0E,0x11,0x11,0x0E,0x11,0x11,0x0E],
  '9': [0x0E,0x11,0x11,0x0F,0x01,0x02,0x0C],
  ':': [0x00,0x0C,0x0C,0x00,0x0C,0x0C,0x00],
  ';': [0x00,0x0C,0x0C,0x00,0x06,0x04,0x08],
  '<': [0x01,0x02,0x04,0x08,0x04,0x02,0x01],
  '=': [0x00,0x00,0x1F,0x00,0x1F,0x00,0x00],
  '>': [0x10,0x08,0x04,0x02,0x04,0x08,0x10],
  '?': [0x0E,0x11,0x01,0x06,0x04,0x00,0x04],
  '@': [0x0E,0x11,0x17,0x15,0x17,0x10,0x0F],
  'A': [0x0E,0x11,0x11,0x1F,0x11,0x11,0x11],
  'B': [0x1E,0x11,0x11,0x1E,0x11,0x11,0x1E],
  'C': [0x0E,0x11,0x10,0x10,0x10,0x11,0x0E],
  'D': [0x1E,0x11,0x11,0x11,0x11,0x11,0x1E],
  'E': [0x1F,0x10,0x10,0x1E,0x10,0x10,0x1F],
  'F': [0x1F,0x10,0x10,0x1E,0x10,0x10,0x10],
  'G': [0x0E,0x11,0x10,0x17,0x11,0x11,0x0F],
  'H': [0x11,0x11,0x11,0x1F,0x11,0x11,0x11],
  'I': [0x0E,0x04,0x04,0x04,0x04,0x04,0x0E],
  'J': [0x07,0x02,0x02,0x02,0x02,0x12,0x0C],
  'K': [0x11,0x12,0x14,0x18,0x14,0x12,0x11],
  'L': [0x10,0x10,0x10,0x10,0x10,0x10,0x1F],
  'M': [0x11,0x1B,0x15,0x15,0x11,0x11,0x11],
  'N': [0x11,0x19,0x15,0x13,0x11,0x11,0x11],
  'O': [0x0E,0x11,0x11,0x11,0x11,0x11,0x0E],
  'P': [0x1E,0x11,0x11,0x1E,0x10,0x10,0x10],
  'Q': [0x0E,0x11,0x11,0x11,0x15,0x12,0x0D],
  'R': [0x1E,0x11,0x11,0x1E,0x14,0x12,0x11],
  'S': [0x0F,0x10,0x10,0x0E,0x01,0x01,0x1E],
  'T': [0x1F,0x04,0x04,0x04,0x04,0x04,0x04],
  'U': [0x11,0x11,0x11,0x11,0x11,0x11,0x0E],
  'V': [0x11,0x11,0x11,0x11,0x11,0x0A,0x04],
  'W': [0x11,0x11,0x11,0x15,0x15,0x1B,0x11],
  'X': [0x11,0x11,0x0A,0x04,0x0A,0x11,0x11],
  'Y': [0x11,0x11,0x0A,0x04,0x04,0x04,0x04],
  'Z': [0x1F,0x01,0x02,0x04,0x08,0x10,0x1F],
  '_': [0x00,0x00,0x00,0x00,0x00,0x00,0x1F],
};

// Tracé d'un pixel LCD arrondi
const drawDot = (ctx: CanvasRenderingContext2D, col: number, row: number) => {
  const x = col * DOT;
  const y = row * DOT;
  ctx.moveTo(x + RX, y);
  ctx.arcTo(x + DRAW, y,     x + DRAW, y + DRAW, RX);
  ctx.arcTo(x + DRAW, y + DRAW, x,     y + DRAW, RX);
  ctx.arcTo(x,        y + DRAW, x,     y,         RX);
  ctx.arcTo(x,        y,        x + DRAW, y,       RX);
  ctx.closePath();
};

export const LcdDisplay: FC<LcdDisplayProps> = ({ lines, showGrid, isSleeping, isBooting, isOff }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // ── Écran éteint : fond complètement noir ─────────────────────────────────
    if (isOff) {
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, BASE_WIDTH, BASE_HEIGHT);
      return;
    }

    // ── 1. Construire la bitmap LCD 96×32 ────────────────────────────────────
    const bitmap = new Uint8Array(COLS * ROWS); // 0 = off, 1 = on

    const setPixel = (col: number, row: number) => {
      if (col >= 0 && col < COLS && row >= 0 && row < ROWS) {
        bitmap[row * COLS + col] = 1;
      }
    };

    if (!isSleeping) {
      // Texte centré sur chaque rangée
      lines.forEach((line, lineIdx) => {
        const text = line.trim();
        if (!text) return;
        const len = Math.min(text.length, CHARS_PER_ROW);
        const startChar = Math.floor((CHARS_PER_ROW - len) / 2);
        const rowY = ROW_Y[lineIdx];

        for (let ci = 0; ci < len; ci++) {
          const glyph = FONT[text[ci]] ?? FONT[' '];
          const charCol = (startChar + ci) * CHAR_COL_STRIDE;
          for (let fy = 0; fy < CHAR_H; fy++) {
            const rowBits = glyph[fy];
            for (let fx = 0; fx < CHAR_W; fx++) {
              if (rowBits & (0x10 >> fx)) {
                setPixel(charCol + fx, rowY + fy);
              }
            }
          }
        }
      });

    }

    // ── 2. Fond uni (vert lime, pas de grille visible) ────────────────────────
    ctx.fillStyle = isSleeping ? COLOR_OFF_SLEEP : COLOR_OFF;
    ctx.fillRect(0, 0, BASE_WIDTH, BASE_HEIGHT);

    // Dégradé radial simulant le rétroéclairage (centre plus clair)
    const backlight = ctx.createRadialGradient(
      BASE_WIDTH * 0.5, BASE_HEIGHT * 0.5, 0,
      BASE_WIDTH * 0.5, BASE_HEIGHT * 0.5, BASE_WIDTH * 0.62
    );
    if (!isSleeping) {
      backlight.addColorStop(0,   'rgba(255, 255, 200, 0.38)');
      backlight.addColorStop(0.5, 'rgba(230, 255, 140, 0.18)');
      backlight.addColorStop(1,   'rgba(180, 230,  60, 0)');
    } else {
      backlight.addColorStop(0, 'rgba(100, 130, 50, 0.12)');
      backlight.addColorStop(1, 'rgba(60,  80,  20, 0)');
    }
    ctx.fillStyle = backlight;
    ctx.fillRect(0, 0, BASE_WIDTH, BASE_HEIGHT);

    // ── 4. Pixels ON (bleu marine) avec ombre portée (ghosting) ──────────────
    ctx.shadowColor    = 'rgba(0, 0, 40, 0.55)';
    ctx.shadowBlur     = 2;
    ctx.shadowOffsetX  = 0.5;
    ctx.shadowOffsetY  = 0.5;

    ctx.beginPath();
    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col < COLS; col++) {
        if (bitmap[row * COLS + col]) drawDot(ctx, col, row);
      }
    }
    ctx.fillStyle = isSleeping ? COLOR_ON_SLEEP : COLOR_ON;
    ctx.fill();

    ctx.shadowColor = 'transparent';
    ctx.shadowBlur  = 0;

    // ── 5. Debug grid ─────────────────────────────────────────────────────────
    if (showGrid) {
      const slotW = BASE_WIDTH / 16;
      ctx.strokeStyle = 'rgba(255, 0, 0, 0.5)';
      ctx.lineWidth   = 1;
      for (let c = 1; c < 16; c++) {
        ctx.beginPath();
        ctx.moveTo(c * slotW + 0.5, 0);
        ctx.lineTo(c * slotW + 0.5, BASE_HEIGHT);
        ctx.stroke();
      }
    }
  }, [lines, showGrid, isSleeping, isOff]);

  return (
    <div className={`lcd ${isOff ? 'lcd-off' : ''} ${isSleeping ? 'lcd-sleep' : ''} ${isBooting ? 'lcd-boot' : ''}`}>
      <canvas ref={canvasRef} className="lcd-canvas" width={BASE_WIDTH} height={BASE_HEIGHT} />
    </div>
  );
};
