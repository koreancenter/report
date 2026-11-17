/**
 * 로컬 기반 성경적 / 선교적 고화질(1920x1080) 아트워크 캔버스 생성기
 * 인터넷 연결 없이도 브라우저 캔버스를 통해 100% 저작권 프리 예술적 배경 이미지를 즉시 생성합니다.
 */

export type ArtThemeStyle = 
  | 'golden-dawn' 
  | 'deep-galilee' 
  | 'sacred-ivory' 
  | 'dark-obsidian' 
  | 'olive-sage';

export type ArtSymbol = 
  | 'cross' 
  | 'compass' 
  | 'scripture' 
  | 'dove' 
  | 'ichthys' 
  | 'mountain';

export interface GenerateArtOptions {
  title: string;
  scripture: string;
  subtitle?: string;
  theme: ArtThemeStyle;
  symbol: ArtSymbol;
  width?: number;
  height?: number;
}

export function generateBiblicalArtDataUrl(options: GenerateArtOptions): string {
  const width = options.width || 1920;
  const height = options.height || 1080;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  // 1. Draw Background Theme
  drawThemeBackground(ctx, width, height, options.theme);

  // 2. Draw Decorative Motif / Symbol in Background
  drawSymbolMotif(ctx, width, height, options.symbol, options.theme);

  // 3. Draw Editorial Frame Borders
  drawEditorialBorders(ctx, width, height, options.theme);

  // 4. Render Typography (Title, Verse, Subtitle)
  renderTypography(ctx, width, height, options);

  try {
    return canvas.toDataURL('image/jpeg', 0.88);
  } catch {
    return canvas.toDataURL('image/png');
  }
}

function drawThemeBackground(
  ctx: CanvasRenderingContext2D, 
  w: number, 
  h: number, 
  theme: ArtThemeStyle
) {
  if (theme === 'golden-dawn') {
    const grad = ctx.createRadialGradient(w * 0.5, h * 0.45, 80, w * 0.5, h * 0.5, w * 0.75);
    grad.addColorStop(0, '#4a3319');
    grad.addColorStop(0.35, '#2e1f10');
    grad.addColorStop(0.75, '#19110a');
    grad.addColorStop(1, '#0c0805');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle sunbeam rays
    ctx.save();
    ctx.translate(w * 0.5, h * 0.45);
    ctx.strokeStyle = 'rgba(235, 180, 110, 0.04)';
    ctx.lineWidth = 2.5;
    for (let angle = 0; angle < Math.PI * 2; angle += Math.PI / 16) {
      ctx.beginPath();
      ctx.moveTo(Math.cos(angle) * 120, Math.sin(angle) * 120);
      ctx.lineTo(Math.cos(angle) * w, Math.sin(angle) * w);
      ctx.stroke();
    }
    ctx.restore();

  } else if (theme === 'deep-galilee') {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#0a1424');
    grad.addColorStop(0.5, '#07101c');
    grad.addColorStop(1, '#04070d');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Starlight particles
    ctx.fillStyle = 'rgba(210, 230, 255, 0.25)';
    const seedPoints = [
      [w * 0.15, h * 0.2, 2.5],
      [w * 0.28, h * 0.12, 1.8],
      [w * 0.75, h * 0.18, 2.2],
      [w * 0.85, h * 0.3, 1.5],
      [w * 0.65, h * 0.1, 3],
      [w * 0.4, h * 0.25, 2],
    ];
    seedPoints.forEach(([x, y, r]) => {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    });

  } else if (theme === 'sacred-ivory') {
    // Warm Korean Hanji Ivory
    ctx.fillStyle = '#f8f5ee';
    ctx.fillRect(0, 0, w, h);

    const grad = ctx.createRadialGradient(w * 0.5, h * 0.5, 200, w * 0.5, h * 0.5, w * 0.8);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.8)');
    grad.addColorStop(1, 'rgba(234, 227, 212, 0.95)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

  } else if (theme === 'olive-sage') {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#152119');
    grad.addColorStop(0.6, '#0f1712');
    grad.addColorStop(1, '#090e0b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

  } else {
    // dark-obsidian
    const grad = ctx.createRadialGradient(w * 0.5, h * 0.4, 100, w * 0.5, h * 0.5, w * 0.75);
    grad.addColorStop(0, '#1c1e24');
    grad.addColorStop(0.5, '#121316');
    grad.addColorStop(1, '#090a0c');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }
}

function drawSymbolMotif(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  symbol: ArtSymbol,
  theme: ArtThemeStyle
) {
  const isLight = theme === 'sacred-ivory';
  const color = isLight ? 'rgba(140, 105, 60, 0.12)' : 'rgba(215, 185, 130, 0.14)';
  const accentColor = isLight ? 'rgba(120, 90, 50, 0.25)' : 'rgba(235, 200, 140, 0.28)';

  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const cx = w * 0.5;
  const cy = h * 0.42;

  if (symbol === 'cross') {
    // Elegant Cross with delicate radiant aura
    ctx.beginPath();
    ctx.arc(cx, cy - 20, 140, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 6;
    // Vertical beam
    ctx.beginPath();
    ctx.moveTo(cx, cy - 140);
    ctx.lineTo(cx, cy + 120);
    ctx.stroke();

    // Horizontal beam
    ctx.beginPath();
    ctx.moveTo(cx - 85, cy - 50);
    ctx.lineTo(cx + 85, cy - 50);
    ctx.stroke();

  } else if (symbol === 'compass') {
    // Global Mission Compass
    ctx.beginPath();
    ctx.arc(cx, cy, 150, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, 175, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 5;
    // North pointer
    ctx.beginPath();
    ctx.moveTo(cx, cy - 140);
    ctx.lineTo(cx - 24, cy);
    ctx.lineTo(cx, cy - 20);
    ctx.lineTo(cx + 24, cy);
    ctx.closePath();
    ctx.stroke();

    // South pointer
    ctx.beginPath();
    ctx.moveTo(cx, cy + 140);
    ctx.lineTo(cx - 24, cy);
    ctx.lineTo(cx, cy + 20);
    ctx.lineTo(cx + 24, cy);
    ctx.closePath();
    ctx.stroke();

  } else if (symbol === 'scripture') {
    // Open Holy Bible icon
    ctx.lineWidth = 4;
    ctx.strokeStyle = accentColor;
    ctx.beginPath();
    // Spine
    ctx.moveTo(cx, cy - 70);
    ctx.lineTo(cx, cy + 80);
    // Left page curve
    ctx.bezierCurveTo(cx - 60, cy + 90, cx - 130, cy + 60, cx - 140, cy + 70);
    ctx.lineTo(cx - 140, cy - 75);
    ctx.bezierCurveTo(cx - 130, cy - 85, cx - 60, cy - 60, cx, cy - 70);
    // Right page curve
    ctx.bezierCurveTo(cx + 60, cy - 60, cx + 130, cy - 85, cx + 140, cy - 75);
    ctx.lineTo(cx + 140, cy + 70);
    ctx.bezierCurveTo(cx + 130, cy + 60, cx + 60, cy + 90, cx, cy + 80);
    ctx.stroke();

  } else if (symbol === 'dove') {
    // Dove of Holy Spirit
    ctx.lineWidth = 4.5;
    ctx.strokeStyle = accentColor;
    ctx.beginPath();
    // Body & Wings
    ctx.moveTo(cx, cy + 30);
    ctx.quadraticCurveTo(cx - 100, cy - 70, cx - 130, cy - 20);
    ctx.quadraticCurveTo(cx - 50, cy - 10, cx, cy);
    ctx.quadraticCurveTo(cx + 50, cy - 10, cx + 130, cy - 20);
    ctx.quadraticCurveTo(cx + 100, cy - 70, cx, cy + 30);
    ctx.stroke();

  } else if (symbol === 'ichthys') {
    // Ancient Christian Fish Symbol
    ctx.lineWidth = 5;
    ctx.strokeStyle = accentColor;
    ctx.beginPath();
    ctx.moveTo(cx - 140, cy);
    ctx.quadraticCurveTo(cx, cy - 90, cx + 130, cy + 60);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(cx - 140, cy);
    ctx.quadraticCurveTo(cx, cy + 90, cx + 130, cy - 60);
    ctx.stroke();

  } else {
    // Mountain
    ctx.lineWidth = 5;
    ctx.strokeStyle = accentColor;
    ctx.beginPath();
    ctx.moveTo(cx - 170, cy + 90);
    ctx.lineTo(cx - 40, cy - 80);
    ctx.lineTo(cx + 40, cy);
    ctx.lineTo(cx + 110, cy - 40);
    ctx.lineTo(cx + 180, cy + 90);
    ctx.stroke();
  }

  ctx.restore();
}

function drawEditorialBorders(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  theme: ArtThemeStyle
) {
  const isLight = theme === 'sacred-ivory';
  const borderCol = isLight ? 'rgba(160, 130, 80, 0.25)' : 'rgba(215, 185, 130, 0.2)';

  ctx.save();
  ctx.strokeStyle = borderCol;
  ctx.lineWidth = 1.5;

  const inset = 60;
  ctx.strokeRect(inset, inset, w - inset * 2, h - inset * 2);

  // Corner Accents
  const cornerSize = 24;
  ctx.lineWidth = 3;
  ctx.strokeStyle = isLight ? 'rgba(160, 130, 80, 0.5)' : 'rgba(215, 185, 130, 0.45)';

  // Top-Left
  ctx.beginPath();
  ctx.moveTo(inset, inset + cornerSize);
  ctx.lineTo(inset, inset);
  ctx.lineTo(inset + cornerSize, inset);
  ctx.stroke();

  // Top-Right
  ctx.beginPath();
  ctx.moveTo(w - inset - cornerSize, inset);
  ctx.lineTo(w - inset, inset);
  ctx.lineTo(w - inset, inset + cornerSize);
  ctx.stroke();

  // Bottom-Left
  ctx.beginPath();
  ctx.moveTo(inset, h - inset - cornerSize);
  ctx.lineTo(inset, h - inset);
  ctx.lineTo(inset + cornerSize, h - inset);
  ctx.stroke();

  // Bottom-Right
  ctx.beginPath();
  ctx.moveTo(w - inset - cornerSize, h - inset);
  ctx.lineTo(w - inset, h - inset);
  ctx.lineTo(w - inset, h - inset - cornerSize);
  ctx.stroke();

  ctx.restore();
}

function renderTypography(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  options: GenerateArtOptions
) {
  const isLight = options.theme === 'sacred-ivory';
  const primaryTextColor = isLight ? '#1a1917' : '#f5f2eb';
  const accentColor = isLight ? '#8a652a' : '#d8b072';
  const mutedColor = isLight ? '#6b6659' : '#a39c8e';

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // 1. Scripture Badge at Top
  ctx.font = '600 24px ui-serif, Georgia, "AppleMyungjo", "Batang", "Noto Serif KR", "Cormorant Garamond", serif';
  ctx.fillStyle = accentColor;
  const badgeText = options.scripture ? `— ${options.scripture.toUpperCase()} —` : '— SCRIPTURE MANIFESTO —';
  ctx.fillText(badgeText, w * 0.5, h * 0.22);

  // 2. Main Title (Editorial Serif Typography)
  ctx.font = '700 64px ui-serif, Georgia, "AppleMyungjo", "Batang", "Noto Serif KR", serif';
  ctx.fillStyle = primaryTextColor;

  // Multi-line word wrap if title is long
  const maxWidth = w * 0.75;
  const words = options.title.split(' ');
  let line = '';
  const lines: string[] = [];

  for (let n = 0; n < words.length; n++) {
    const testLine = line + words[n] + ' ';
    const metrics = ctx.measureText(testLine);
    if (metrics.width > maxWidth && n > 0) {
      lines.push(line.trim());
      line = words[n] + ' ';
    } else {
      line = testLine;
    }
  }
  lines.push(line.trim());

  const startY = h * 0.65 - ((lines.length - 1) * 40);
  lines.forEach((l, idx) => {
    ctx.fillText(l, w * 0.5, startY + (idx * 80));
  });

  // 3. Subtitle / Motto at Bottom
  if (options.subtitle) {
    ctx.font = '400 28px ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", sans-serif';
    ctx.fillStyle = mutedColor;
    ctx.fillText(options.subtitle, w * 0.5, h * 0.84);
  }

  ctx.restore();
}
