import { createWorker, PSM } from 'tesseract.js';

export interface DashboardReading {
  odometer: number | null;
  soc: number | null;
  confidence: number;
  rawText: string;
}

type PreprocessMode = 'threshold' | 'invert' | 'high-contrast';

function preprocessImage(dataUrl: string, mode: PreprocessMode): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      // 2× upscale — Tesseract accuracy improves significantly on larger inputs
      const SCALE = 2;
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth * SCALE;
      canvas.height = img.naturalHeight * SCALE;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const { data } = imageData;

      for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        // Luminance-weighted grayscale
        let gray = 0.299 * r + 0.587 * g + 0.114 * b;

        if (mode === 'high-contrast') {
          // Aggressive stretch then hard threshold — good for faint digital digits
          gray = Math.min(255, Math.max(0, (gray - 128) * 2.5 + 128));
          gray = gray > 100 ? 255 : 0;
        } else if (mode === 'invert') {
          // Inverted threshold — for white-on-dark dashboards (eSprinter default)
          gray = 255 - gray;
          gray = gray > 128 ? 255 : 0;
        } else {
          gray = gray > 128 ? 255 : 0;
        }

        data[i] = data[i + 1] = data[i + 2] = gray;
        data[i + 3] = 255;
      }

      ctx.putImageData(imageData, 0, 0);
      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = reject;
    img.src = dataUrl;
  });
}

function parseOdometer(text: string): number | null {
  // Handles: 12345 km | 12,345 | 1 234 km | 12345.6
  const patterns = [
    /\b(\d{1,3}(?:[,\s]\d{3})+(?:\.\d+)?)\s*(?:km|KM|mi|MI)?\b/,
    /\b(\d{4,7}(?:\.\d)?)\s*(?:km|KM|mi|MI)?\b/,
  ];
  const candidates: number[] = [];
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) {
      const num = parseFloat(match[1].replace(/[,\s]/g, ''));
      if (num > 0 && num < 2_000_000) candidates.push(Math.round(num));
    }
  }
  if (!candidates.length) return null;
  // Odometer is the largest plausible number found
  return Math.max(...candidates);
}

function parseSoc(text: string): number | null {
  const patterns = [
    /\b(\d{1,3})\s*%/,
    /(?:soc|bat(?:tery)?|charge)[:\s]+(\d{1,3})/i,
    /\b(\d{1,3})\s*(?:percent|pct)\b/i,
  ];
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) {
      const val = parseInt(match[1], 10);
      if (val >= 0 && val <= 100) return val;
    }
  }
  return null;
}

// xhigh effort: 4-pass multi-preprocess strategy with early-exit on full match.
// Ordering: most likely to succeed for eSprinter dark-background LCD first.
const PASSES: Array<{ mode: PreprocessMode; psm: PSM }> = [
  { mode: 'invert',        psm: PSM.SINGLE_BLOCK },  // dark-bg white digits
  { mode: 'threshold',     psm: PSM.AUTO },           // standard light-bg
  { mode: 'high-contrast', psm: PSM.SINGLE_BLOCK },  // faint LCD segments
  { mode: 'high-contrast', psm: PSM.SPARSE_TEXT },   // widely-spaced digits
];

export async function extractDashboardData(imageDataUrl: string): Promise<DashboardReading> {
  const worker = await createWorker('eng');

  try {
    let best: DashboardReading = { odometer: null, soc: null, confidence: 0, rawText: '' };

    for (const { mode, psm } of PASSES) {
      const processed = await preprocessImage(imageDataUrl, mode);

      await worker.setParameters({
        // Restrict alphabet to characters that appear on digital dashboards
        tessedit_char_whitelist: '0123456789.,%kKmM ',
        tessedit_pageseg_mode: psm,
      });

      const { data } = await worker.recognize(processed);

      const reading: DashboardReading = {
        odometer: parseOdometer(data.text),
        soc: parseSoc(data.text),
        confidence: Math.round(data.confidence),
        rawText: data.text.trim(),
      };

      // Early exit: both values found at reasonable confidence
      if (reading.odometer !== null && reading.soc !== null && data.confidence > 50) {
        return reading;
      }

      // Keep whichever pass found the most fields at highest confidence
      const prevFields = (best.odometer !== null ? 1 : 0) + (best.soc !== null ? 1 : 0);
      const newFields = (reading.odometer !== null ? 1 : 0) + (reading.soc !== null ? 1 : 0);

      if (newFields > prevFields || (newFields === prevFields && data.confidence > best.confidence)) {
        best = reading;
      }
    }

    return best;
  } finally {
    await worker.terminate();
  }
}
