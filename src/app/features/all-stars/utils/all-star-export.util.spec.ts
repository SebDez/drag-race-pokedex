import {
  buildDrqExportFilename,
  isShareAbortError,
  slugifyFilenamePart,
  waitForShareCardImages,
} from './all-star-export.util';

describe('slugifyFilenamePart', () => {
  it('slugifies titles for filenames', () => {
    expect(slugifyFilenamePart('All Stars: Legends!!')).toBe('All_Stars_Legends');
  });

  it('strips accents', () => {
    expect(slugifyFilenamePart("Saison d'été")).toBe('Saison_d_ete');
  });

  it('falls back when empty', () => {
    expect(slugifyFilenamePart('   ')).toBe('cast');
  });
});

describe('buildDrqExportFilename', () => {
  it('prefixes with DRQ_', () => {
    expect(buildDrqExportFilename('My Cast')).toBe('DRQ_My_Cast.png');
  });
});

describe('isShareAbortError', () => {
  it('detects DOMException AbortError', () => {
    expect(isShareAbortError(new DOMException('Cancelled', 'AbortError'))).toBe(true);
  });

  it('ignores other errors', () => {
    expect(isShareAbortError(new Error('cors'))).toBe(false);
    expect(isShareAbortError(new DOMException('Nope', 'NotAllowedError'))).toBe(false);
    expect(isShareAbortError(null)).toBe(false);
  });
});

describe('waitForShareCardImages', () => {
  it('resolves immediately when there are no images', async () => {
    const node = document.createElement('div');
    await expect(waitForShareCardImages(node)).resolves.toBeUndefined();
  });

  it('resolves when images are already complete', async () => {
    const node = document.createElement('div');
    const img = document.createElement('img');
    Object.defineProperty(img, 'complete', { value: true });
    node.appendChild(img);
    await expect(waitForShareCardImages(node)).resolves.toBeUndefined();
  });

  it('waits for load events on incomplete images', async () => {
    const node = document.createElement('div');
    const img = document.createElement('img');
    Object.defineProperty(img, 'complete', { value: false });
    node.appendChild(img);

    const pending = waitForShareCardImages(node, 2_000);
    img.dispatchEvent(new Event('load'));
    await expect(pending).resolves.toBeUndefined();
  });
});
