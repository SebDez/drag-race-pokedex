import { toPng } from 'html-to-image';
import { ALL_STAR_EXPORT_SIZE } from '../constants/all-star.constants';

/**
 * Capture the share card as PNG at ~ALL_STAR_EXPORT_SIZE.
 * Scales from the *rendered* layout (no width/height style override) so flex/grid
 * fill matches the on-screen preview — forcing 1080×1080 inline used to leave
 * the cast stuck at the top of an empty square.
 */
export async function exportShareCardToPng(node: HTMLElement): Promise<Blob> {
  const rect = node.getBoundingClientRect();
  const rendered = Math.max(rect.width, 1);
  const pixelRatio = Math.min(3, Math.max(2, ALL_STAR_EXPORT_SIZE / rendered));

  const dataUrl = await toPng(node, {
    cacheBust: true,
    pixelRatio,
    // Keep clone layout identical to preview; only neutralize transforms.
    style: {
      transform: 'none',
      margin: '0',
    },
  });

  const response = await fetch(dataUrl);
  const blob = await response.blob();
  if (!blob || blob.size === 0) {
    throw new Error('empty-export');
  }
  return blob;
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = 'noopener';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export async function sharePngBlob(
  blob: Blob,
  title: string,
  filename: string,
): Promise<'shared' | 'downloaded'> {
  const file = new File([blob], filename, { type: 'image/png' });
  const nav = navigator as Navigator & {
    canShare?: (data?: ShareData) => boolean;
    share?: (data?: ShareData) => Promise<void>;
  };

  if (typeof nav.share === 'function') {
    const data: ShareData = { files: [file], title, text: title };
    const canShareFiles =
      typeof nav.canShare !== 'function' || nav.canShare({ files: [file] });
    if (canShareFiles) {
      await nav.share(data);
      return 'shared';
    }
  }

  downloadBlob(blob, filename);
  return 'downloaded';
}

/** Season / cast name slug for `DRQ_[name].png`. */
export function slugifyFilenamePart(title: string): string {
  const slug = title
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40);
  return slug.length > 0 ? slug : 'cast';
}

export function buildDrqExportFilename(title: string): string {
  return `DRQ_${slugifyFilenamePart(title)}.png`;
}
