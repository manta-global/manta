vi.mock('electron', () => ({
  ipcMain: { handle: vi.fn() },
  nativeImage: { createFromPath: vi.fn() },
  BrowserWindow: { fromWebContents: vi.fn() },
}));

vi.mock('../settings', () => ({
  default: { get: vi.fn(), set: vi.fn() },
}));

vi.mock('node:fs/promises', () => ({
  readFile: vi.fn(),
  stat: vi.fn(),
}));

import { BrowserWindow, ipcMain, nativeImage } from 'electron';
import { readFile, stat } from 'node:fs/promises';
import appConfig from '../settings';
import { validatePdfSnapshotPayload } from '../../helpers/email';
import { MAX_LOGO_DATA_URL } from '../../helpers/logoLimits';

const FILE = '/tmp/manta-plan-028-logo.svg';
const SVG = '<svg xmlns="http://www.w3.org/2000/svg"></svg>';
const MAX = 2 * 1024 * 1024;

describe('process-logo', () => {
  let processLogo;
  const mainWin = { id: 1, isDestroyed: () => false };
  const trustedEvent = {
    sender: { mainFrame: 'frame' },
    senderFrame: 'frame',
  };

  beforeAll(async () => {
    ipcMain.handle.mockImplementation((channel, fn) => {
      if (channel === 'process-logo') processLogo = fn;
    });
    await import('../logo.js');
  });

  beforeEach(() => {
    appConfig.get.mockImplementation(key => {
      if (key === 'mainWindowID') return 1;
      if (key === 'previewWindowID') return 2;
      return undefined;
    });
    BrowserWindow.fromWebContents.mockReturnValue(mainWin);
    readFile.mockReset();
    stat.mockReset();
    nativeImage.createFromPath.mockReset();
  });

  it('returns an svg data url for a trusted main frame and a small svg', async () => {
    stat.mockResolvedValue({ size: SVG.length, isFile: () => true });
    readFile.mockResolvedValue(Buffer.from(SVG));
    const res = await processLogo(trustedEvent, FILE);
    expect(res.dataUrl).toBe(
      'data:image/svg+xml;base64,' + Buffer.from(SVG).toString('base64')
    );
    expect(res.dataUrl.startsWith('data:image/svg+xml;base64,')).toBe(true);
  });

  it.each([1_600_046, MAX])(
    'accepts an uploaded %i-byte SVG at the PDF snapshot boundary',
    async size => {
      const data = Buffer.from(SVG.padEnd(size, ' '));
      stat.mockResolvedValue({ size: data.length, isFile: () => true });
      readFile.mockResolvedValue(data);
      const { dataUrl } = await processLogo(trustedEvent, FILE);
      expect(dataUrl).toBe(
        'data:image/svg+xml;base64,' + data.toString('base64')
      );
      const payload = {
        invoice: { _id: 'large-logo' },
        snapshot: { profile: { logo: dataUrl }, configs: {}, language: 'en' },
      };
      expect(validatePdfSnapshotPayload(payload)).toEqual(payload);
    }
  );

  it('rejects the preview window and does not read', async () => {
    BrowserWindow.fromWebContents.mockReturnValue({
      id: 2,
      isDestroyed: () => false,
    });
    const res = await processLogo(trustedEvent, FILE);
    expect(res).toEqual({ ok: false, error: 'untrusted-sender' });
    expect(readFile).not.toHaveBeenCalled();
  });

  it('rejects a sub-frame and does not read', async () => {
    const res = await processLogo(
      { sender: { mainFrame: 'frame' }, senderFrame: 'child' },
      FILE
    );
    expect(res).toEqual({ ok: false, error: 'untrusted-sender' });
    expect(readFile).not.toHaveBeenCalled();
  });

  it('rejects a file over 2 MiB and does not read', async () => {
    stat.mockResolvedValue({ size: MAX + 1, isFile: () => true });
    const res = await processLogo(trustedEvent, FILE);
    expect(res).toEqual({ error: 'too-large' });
    expect(readFile).not.toHaveBeenCalled();
  });

  it('rejects a file that grew beyond 2 MiB after stat', async () => {
    stat.mockResolvedValue({ size: 8, isFile: () => true });
    readFile.mockResolvedValue(Buffer.alloc(MAX + 1));
    expect(await processLogo(trustedEvent, FILE)).toEqual({
      error: 'too-large',
    });
    expect(nativeImage.createFromPath).not.toHaveBeenCalled();
  });

  it.each([32, MAX_LOGO_DATA_URL, MAX_LOGO_DATA_URL + 1])(
    'bounds the converted raster data URL at %i characters',
    async size => {
      stat.mockResolvedValue({ size: 8, isFile: () => true });
      readFile.mockResolvedValue(Buffer.from('a-raster'));
      const dataUrl = 'data:image/png;base64,'.padEnd(size, 'A');
      nativeImage.createFromPath.mockReturnValue({
        isEmpty: () => false,
        resize: () => ({ toDataURL: () => dataUrl }),
      });
      const result = await processLogo(trustedEvent, FILE);
      if (size > MAX_LOGO_DATA_URL) {
        expect(result).toEqual({ error: 'too-large' });
      } else {
        expect(result).toEqual({ dataUrl });
        expect(() =>
          validatePdfSnapshotPayload({
            invoice: { _id: 'raster-logo' },
            snapshot: {
              profile: { logo: result.dataUrl },
              configs: {},
              language: 'en',
            },
          })
        ).not.toThrow();
      }
    }
  );

  it('returns unsupported when the raster image is empty', async () => {
    stat.mockResolvedValue({ size: 8, isFile: () => true });
    readFile.mockResolvedValue(Buffer.from('not-an-svg'));
    nativeImage.createFromPath.mockReturnValue({ isEmpty: () => true });
    const res = await processLogo(trustedEvent, FILE);
    expect(res).toEqual({ error: 'Unsupported image file' });
  });
});
