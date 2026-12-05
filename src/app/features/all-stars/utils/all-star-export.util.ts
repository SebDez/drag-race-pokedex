import { toPng } from 'html-to-image';
import { ALL_STAR_EXPORT_SIZE } from '../constants/all-star.constants';

const IMAGE_WAIT_TIMEOUT_MS = 8_000;

/** True when the user dismissed the native share sheet (or similar cancel). */
export function isShareAbortError(error: unknown): boolean {
  if (error instanceof DOMException) {
    return error.name === 'AbortError';
  }
  if (error && typeof error === 'object' && 'name' in error) {
    return (error as { name?: string }).name === 'AbortError';
  }
  return false;
}

/**
 * Wait for `<img>` elements in the share card to settle (load or error)
 * so PNG export does not capture empty placeholders.
 */
export function waitForShareCardImages(
  node: HTMLElement,
  timeoutMs = IMAGE_WAIT_TIMEOUT_MS,
): Promise<void> {
  const images = Array.from(node.querySelectorAll('img'));
  if (images.length === 0) {
    return Promise.resolve();
  }

  return Promise.all(
    images.map(
      (img) =>
        new Promise<void>((resolve) => {
          if (img.complete) {
            resolve();
            return;
          }
          let settled = false;
          const done = (): void => {
            if (settled) {
              return;
            }
            settled = true;
            img.removeEventListener('load', done);
            img.removeEventListener('error', done);
            resolve();
          };
          img.addEventListener('load', done);
          img.addEventListener('error', done);
          window.setTimeout(done, timeoutMs);
        }),
    ),
  ).then(() => undefined);
}

/**
 * Capture the share card as PNG at ~ALL_STAR_EXPORT_SIZE.
 * Scales from the *rendered* layout (no width/height style override) so flex/grid
 * fill matches the on-screen preview — forcing 1080×1080 inline used to leave
 * the cast stuck at the top of an empty square.
 */
export async function exportShareCardToPng(node: HTMLElement): Promise<Blob> {
  await waitForShareCardImages(node);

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
