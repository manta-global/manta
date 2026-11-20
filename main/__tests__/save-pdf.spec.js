vi.mock('electron', () => ({
  ipcMain: { on: vi.fn(), handle: vi.fn() },
  shell: { openPath: vi.fn(), showItemInFolder: vi.fn() },
  BrowserWindow: { fromId: vi.fn(), fromWebContents: vi.fn() },
}));

vi.mock('../settings', () => ({
  default: { get: vi.fn(), set: vi.fn() },
}));

vi.mock('../print-invoice-pdf', () => ({
  writeInvoicePdf: vi.fn(),
}));

vi.mock('../preview-pdf-coordinator', async importOriginal => {
  const actual = await importOriginal();
  return { ...actual, runPreviewPdfJob: vi.fn() };
});

import path from 'node:path';
import os from 'node:os';
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { EventEmitter } from 'node:events';
import { BrowserWindow, ipcMain, shell } from 'electron';
import appConfig from '../settings';
import { runPreviewPdfJob } from '../preview-pdf-coordinator';
import { writeInvoicePdf } from '../print-invoice-pdf';

const EXPORT_DIR = path.join(os.tmpdir(), 'manta-save-pdf');

describe('save-pdf ipc handler', () => {
  let savePdf;
  let revealFile;
  let store;
  const mainWin = {
    id: 1,
    isDestroyed: () => false,
    webContents: { send: vi.fn() },
  };
  const trustedEvent = {
    sender: { mainFrame: 'frame', send: vi.fn() },
    senderFrame: 'frame',
  };
  const payload = {
    invoice: { _id: 'inv-1', docType: 'invoice', invoiceID: 'INV-1' },
    snapshot: {
      profile: { company: 'Co' },
      configs: { template: 'business' },
      language: 'en',
    },
    docType: 'invoice',
  };

  beforeAll(async () => {
    ipcMain.handle.mockImplementation((channel, fn) => {
      if (channel === 'save-pdf') savePdf = fn;
    });
    ipcMain.on.mockImplementation((channel, fn) => {
      if (channel === 'reveal-file') revealFile = fn;
    });
    await import('../save-pdf.js');
  });

  beforeEach(() => {
    store = {
      mainWindowID: 1,
      previewWindowID: 2,
      'invoice.exportDir': EXPORT_DIR,
      'onboarding.exportedPdf': false,
      'general.previewPDF': true,
    };
    appConfig.get.mockImplementation(key => store[key]);
    appConfig.set.mockImplementation((key, value) => {
      store[key] = value;
    });
    BrowserWindow.fromWebContents.mockReturnValue(mainWin);
    BrowserWindow.fromId.mockReturnValue(mainWin);
    runPreviewPdfJob.mockReset();
    shell.openPath.mockClear();
    shell.showItemInFolder.mockClear();
    mainWin.webContents.send.mockClear();
    trustedEvent.sender.send.mockClear();
  });

  it('registers save-pdf as an invoke handler', () => {
    expect(savePdf).toBeTypeOf('function');
    expect(ipcMain.on.mock.calls.map(c => c[0])).not.toContain('save-pdf');
  });

  it('rejects the hidden preview window', async () => {
    BrowserWindow.fromWebContents.mockReturnValueOnce({
      id: 2,
      isDestroyed: () => false,
    });
    const res = await savePdf(trustedEvent, payload);
    expect(res).toEqual({ ok: false, error: 'untrusted-sender' });
    expect(runPreviewPdfJob).not.toHaveBeenCalled();
  });

  it('rejects a sub-frame of the main window', async () => {
    const res = await savePdf(
      { sender: { mainFrame: 'frame' }, senderFrame: 'child' },
      payload
    );
    expect(res).toEqual({ ok: false, error: 'untrusted-sender' });
    expect(runPreviewPdfJob).not.toHaveBeenCalled();
  });

  it('rejects an invalid snapshot', async () => {
    const res = await savePdf(trustedEvent, {
      ...payload,
      snapshot: { language: 'xx' },
    });
    expect(res).toEqual({ ok: false, error: 'invalid-request' });
    expect(runPreviewPdfJob).not.toHaveBeenCalled();
  });

  it('prints the snapshot into the export dir and returns the path', async () => {
    runPreviewPdfJob.mockImplementation(async (_cfg, _write, params) =>
      Promise.resolve(params.pdfPath)
    );
    const res = await savePdf(trustedEvent, payload);
    expect(res.ok).toBe(true);
    expect(path.dirname(res.pdfPath)).toBe(EXPORT_DIR);
    expect(runPreviewPdfJob).toHaveBeenCalledWith(appConfig, writeInvoicePdf, {
      invoice: payload.invoice,
      snapshot: payload.snapshot,
      pdfPath: res.pdfPath,
      writeFlag: 'w',
    });
    expect(store['onboarding.exportedPdf']).toBe(true);
    expect(mainWin.webContents.send).toHaveBeenCalledWith(
      'onboarding-updated',
      { exportedPdf: true }
    );
    expect(shell.openPath).toHaveBeenCalledWith(res.pdfPath);
    expect(trustedEvent.sender.send).not.toHaveBeenCalled();
  });

  it('sends an accepted maximum-size SVG logo to the PDF render job', async () => {
    const svg = '<svg xmlns="http://www.w3.org/2000/svg"></svg>'.padEnd(
      2 * 1024 * 1024,
      ' '
    );
    const logo =
      'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64');
    const request = {
      ...payload,
      snapshot: { ...payload.snapshot, profile: { logo } },
    };
    const res = await savePdf(trustedEvent, request);
    expect(res).toEqual({
      ok: true,
      pdfPath: path.join(EXPORT_DIR, 'inv-1.pdf'),
    });
    expect(runPreviewPdfJob).toHaveBeenCalledWith(appConfig, writeInvoicePdf, {
      invoice: request.invoice,
      snapshot: request.snapshot,
      pdfPath: res.pdfPath,
      writeFlag: 'w',
    });
  });

  it.each([
    ['imported/a/inv-1', 'imported/b/inv-1'],
    ['a'.repeat(300) + 'x', 'a'.repeat(300) + 'y'],
    ['inv-1', 'INV-1'],
  ])(
    'exports distinct imported IDs %j and %j to distinct stable paths',
    async (a, b) => {
      const jobs = [];
      runPreviewPdfJob.mockImplementation(async (_cfg, _write, params) => {
        jobs.push(params);
        return params.pdfPath;
      });
      const results = [];
      for (const id of [a, b, a]) {
        const request = {
          ...payload,
          invoice: { ...payload.invoice, _id: id },
        };
        results.push(await savePdf(trustedEvent, request));
      }
      for (let i = 0; i < results.length; i += 1) {
        expect(results[i]).toEqual({ ok: true, pdfPath: jobs[i].pdfPath });
        expect(path.dirname(jobs[i].pdfPath)).toBe(EXPORT_DIR);
        expect(jobs[i].writeFlag).toBe('w');
      }
      expect(jobs.map(job => job.invoice._id)).toEqual([a, b, a]);
      expect(jobs[0].pdfPath.toLowerCase()).not.toBe(
        jobs[1].pdfPath.toLowerCase()
      );
      expect(jobs[0].pdfPath).toBe(jobs[2].pdfPath);
    }
  );

  it('keeps document-type exports separate from literal invoice ID prefixes', async () => {
    const jobs = [];
    runPreviewPdfJob.mockImplementation(async (_cfg, _write, params) => {
      jobs.push(params);
      return params.pdfPath;
    });
    for (const [id, docType] of [
      ['inv-1', 'estimate'],
      ['estimate-inv-1', 'invoice'],
      ['inv-1', 'creditNote'],
      ['credit-note-inv-1', 'invoice'],
    ]) {
      const result = await savePdf(trustedEvent, {
        ...payload,
        invoice: { ...payload.invoice, _id: id, docType },
        docType,
      });
      expect(result).toEqual({ ok: true, pdfPath: jobs.at(-1).pdfPath });
    }
    expect(jobs[0].pdfPath).toBe(path.join(EXPORT_DIR, 'estimate-inv-1.pdf'));
    expect(jobs[2].pdfPath).toBe(
      path.join(EXPORT_DIR, 'credit-note-inv-1.pdf')
    );
    expect(new Set(jobs.map(job => job.pdfPath)).size).toBe(4);
  });

  it.each(['estimate-', 'credit-note-'])(
    'preserves all PDF exports for the same long %s ID across types',
    async prefix => {
      const coordinator = await vi.importActual('../preview-pdf-coordinator');
      const exportDir = await mkdtemp(
        path.join(os.tmpdir(), 'manta-pdf-types-')
      );
      const previewIpc = new EventEmitter();
      let renderedInvoice;
      const previewWindow = {
        isDestroyed: () => false,
        webContents: {
          mainFrame: 'preview-frame',
          send: (_channel, job) => {
            renderedInvoice = job.invoice;
            queueMicrotask(() => {
              previewIpc.emit(
                'preview-rendered',
                {
                  sender: previewWindow.webContents,
                  senderFrame: 'preview-frame',
                },
                { requestId: job.requestId, invoiceId: job.invoice._id }
              );
            });
          },
        },
      };
      coordinator.__resetForTests();
      coordinator.__setElectronForTests({
        ipcMain: previewIpc,
        BrowserWindow: { fromId: () => previewWindow },
      });
      runPreviewPdfJob.mockImplementation(coordinator.runPreviewPdfJob);
      // Use distinct render output with real coordinator flags and disk writes.
      writeInvoicePdf.mockImplementation(async (_win, pdfPath, options) => {
        await writeFile(pdfPath, renderedInvoice.invoiceID, options);
        return pdfPath;
      });
      store['invoice.exportDir'] = exportDir;
      store['general.previewPDF'] = false;
      const archive = path.join(exportDir, 'archived.pdf');
      try {
        await writeFile(archive, 'archived PDF');
        const exports = [];
        for (const docType of [
          'invoice',
          'estimate',
          'creditNote',
          'invoice',
        ]) {
          const content = `${docType} export ${exports.length}`;
          const result = await savePdf(trustedEvent, {
            ...payload,
            invoice: {
              ...payload.invoice,
              _id: prefix.repeat(40),
              docType,
              invoiceID: content,
            },
            docType,
          });
          expect(result.ok).toBe(true);
          expect(path.dirname(result.pdfPath)).toBe(exportDir);
          exports.push({ ...result, content });
        }
        expect(
          new Set(exports.slice(0, 3).map(result => result.pdfPath)).size
        ).toBe(3);
        expect(exports[3].pdfPath).toBe(exports[0].pdfPath);
        for (const result of exports.slice(1)) {
          expect(await readFile(result.pdfPath, 'utf8')).toBe(result.content);
        }
        expect(await readFile(archive, 'utf8')).toBe('archived PDF');
        expect(await readdir(exportDir)).toHaveLength(4);
      } finally {
        coordinator.__resetForTests();
        coordinator.__setElectronForTests(null);
        writeInvoicePdf.mockReset();
        await rm(exportDir, { recursive: true, force: true });
      }
    }
  );

  it('does not open the file when previewPDF is off', async () => {
    store['general.previewPDF'] = false;
    store['onboarding.exportedPdf'] = true;
    runPreviewPdfJob.mockResolvedValue('/x.pdf');
    const res = await savePdf(trustedEvent, payload);
    expect(res.ok).toBe(true);
    expect(shell.openPath).not.toHaveBeenCalled();
    expect(mainWin.webContents.send).not.toHaveBeenCalled();
  });

  it('returns the error message when the print fails', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    runPreviewPdfJob.mockRejectedValue(new Error('preview-timeout'));
    const res = await savePdf(trustedEvent, payload);
    expect(res).toEqual({ ok: false, error: 'preview-timeout' });
    spy.mockRestore();
  });

  it('reveals a file only for the main window main frame', () => {
    revealFile(trustedEvent, '/tmp/a.pdf');
    expect(shell.showItemInFolder).toHaveBeenCalledWith('/tmp/a.pdf');
    shell.showItemInFolder.mockClear();
    BrowserWindow.fromWebContents.mockReturnValueOnce({
      id: 2,
      isDestroyed: () => false,
    });
    revealFile(trustedEvent, '/tmp/a.pdf');
    revealFile(
      { sender: { mainFrame: 'frame' }, senderFrame: 'child' },
      '/tmp/a.pdf'
    );
    expect(shell.showItemInFolder).not.toHaveBeenCalled();
  });
});
