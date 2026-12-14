import QRCode from 'qrcode';

export function getPublicOrigin(): string {
  if (typeof window === 'undefined') return 'https://passmark.app';
  if (window.location.protocol === 'file:' || window.location.origin === 'null') {
    return 'https://passmark.app';
  }
  return window.location.origin;
}

export function formatMoney(minorUnits: number, currency = 'USD'): string {
  const value = minorUnits / 100;
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      minimumFractionDigits: value % 1 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return `${currency} ${value.toFixed(2)}`;
  }
}

export function formatShortDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return iso;
  }
}

export function formatDateTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

function escapeHtml(str: string): string {
  return str
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export async function exportQrPosterPng(options: {
  businessName: string;
  headline: string;
  subline: string;
  joinUrl: string;
  variant: 'poster' | 'story';
}): Promise<void> {
  const width = options.variant === 'story' ? 1080 : 1200;
  const height = options.variant === 'story' ? 1920 : 1600;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Deep midnight navy frame
  ctx.fillStyle = '#081822';
  ctx.fillRect(0, 0, width, height);

  // Midnight slate card container with champagne border
  const pad = 80;
  const cardX = pad;
  const cardY = options.variant === 'story' ? 180 : 100;
  const cardW = width - pad * 2;
  const cardH = height - cardY - pad;

  ctx.fillStyle = '#102836';
  ctx.beginPath();
  ctx.roundRect(cardX, cardY, cardW, cardH, 40);
  ctx.fill();

  ctx.strokeStyle = '#EDD9B5';
  ctx.lineWidth = 4;
  ctx.stroke();

  // Business name
  ctx.fillStyle = '#EDD9B5';
  ctx.font = '700 42px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(options.businessName.toUpperCase(), width / 2, cardY + 110);

  // Headline
  ctx.fillStyle = '#F7F4EC';
  ctx.font = '800 66px sans-serif';
  ctx.fillText(options.headline, width / 2, cardY + 220, cardW - 120);

  // Subline
  ctx.fillStyle = '#9DB3BF';
  ctx.font = '500 30px sans-serif';
  ctx.fillText(options.subline, width / 2, cardY + 290, cardW - 140);

  // Crisp QR code block
  const qrSize = options.variant === 'story' ? 620 : 580;
  const qrCanvas = document.createElement('canvas');
  await QRCode.toCanvas(qrCanvas, options.joinUrl, {
    width: qrSize,
    margin: 2,
    color: { dark: '#081822', light: '#F7F4EC' },
  });

  const qrBoxX = (width - qrSize - 60) / 2;
  const qrBoxY = cardY + 370;
  ctx.fillStyle = '#F7F4EC';
  ctx.beginPath();
  ctx.roundRect(qrBoxX, qrBoxY, qrSize + 60, qrSize + 60, 28);
  ctx.fill();
  ctx.strokeStyle = '#EDD9B5';
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.drawImage(qrCanvas, qrBoxX + 30, qrBoxY + 30, qrSize, qrSize);

  // Steps footer
  ctx.fillStyle = '#EDD9B5';
  ctx.font = '700 30px sans-serif';
  ctx.fillText('1. SCAN   ·   2. SAVE TO WALLET   ·   3. COLLECT', width / 2, qrBoxY + qrSize + 150);

  ctx.fillStyle = '#9DB3BF';
  ctx.font = '500 24px monospace';
  ctx.fillText('APPLE WALLET & GOOGLE WALLET · NO APP REQUIRED', width / 2, qrBoxY + qrSize + 205);

  const link = document.createElement('a');
  link.download = `${options.businessName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${options.variant}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

export async function exportQrPosterPrintPdf(options: {
  businessName: string;
  headline: string;
  subline: string;
  joinUrl: string;
}): Promise<void> {
  const qrDataUrl = await QRCode.toDataURL(options.joinUrl, {
    width: 480,
    margin: 2,
    color: { dark: '#081822', light: '#F7F4EC' },
  });

  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(options.businessName)} — Counter QR Poster</title>
  <style>
    @page { size: A4 portrait; margin: 18mm; }
    body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, sans-serif; background: #081822; color: #F7F4EC; display: flex; justify-content: center; align-items: center; min-height: 100vh; }
    .card { background: #102836; border-radius: 28px; padding: 48px 40px; width: 100%; max-width: 560px; text-align: center; border: 2px solid #EDD9B5; }
    .org { font-size: 15px; font-weight: 700; letter-spacing: 0.14em; text-transform: uppercase; margin-bottom: 16px; color: #EDD9B5; }
    h1 { font-size: 38px; line-height: 1.08; margin: 0 0 12px; letter-spacing: -0.03em; color: #F7F4EC; }
    p { font-size: 16px; color: #9DB3BF; margin: 0 0 32px; }
    .qr { display: inline-block; padding: 18px; border: 3px solid #EDD9B5; border-radius: 20px; background: #F7F4EC; }
    .qr img { width: 260px; height: 260px; display: block; }
    .steps { margin-top: 28px; font-weight: 700; font-size: 14px; letter-spacing: 0.06em; color: #EDD9B5; }
    .foot { margin-top: 8px; font-size: 12px; color: #9DB3BF; font-family: monospace; }
  </style>
</head>
<body>
  <div class="card">
    <div class="org">${escapeHtml(options.businessName)}</div>
    <h1>${escapeHtml(options.headline)}</h1>
    <p>${escapeHtml(options.subline)}</p>
    <div class="qr"><img src="${qrDataUrl}" alt="Loyalty join QR code" /></div>
    <div class="steps">1. SCAN · 2. ADD TO WALLET · 3. EARN REWARDS</div>
    <div class="foot">WORKS WITH APPLE WALLET &amp; GOOGLE WALLET</div>
  </div>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${options.businessName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-poster-print.html`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
