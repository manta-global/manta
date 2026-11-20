import { ipcMain, nativeImage } from 'electron';
import { readFile, stat } from 'node:fs/promises';

import isSvg from 'is-svg';
import { isMainWindowMainFrame } from './main-window-sender';
import { MAX_LOGO_BYTES, MAX_LOGO_DATA_URL } from '../helpers/logoLimits';

ipcMain.handle('process-logo', async (event, filePath) => {
  if (!isMainWindowMainFrame(event)) {
    return { ok: false, error: 'untrusted-sender' };
  }
  let info;
  try {
    info = await stat(filePath);
  } catch {
    return { error: 'not-a-file' };
  }
  if (!info.isFile()) {
    return { error: 'not-a-file' };
  }
  if (info.size > MAX_LOGO_BYTES) {
    return { error: 'too-large' };
  }
  const data = await readFile(filePath);
  if (data.length > MAX_LOGO_BYTES) {
    return { error: 'too-large' };
  }
  let dataUrl;
  if (isSvg(data.toString('utf8'))) {
    dataUrl = 'data:image/svg+xml;base64,' + data.toString('base64');
  } else {
    const image = nativeImage.createFromPath(filePath);
    if (image.isEmpty()) return { error: 'Unsupported image file' };
    dataUrl = image.resize({ width: 500 }).toDataURL();
  }
  if (dataUrl.length > MAX_LOGO_DATA_URL) {
    return { error: 'too-large' };
  }
  return { dataUrl };
});
