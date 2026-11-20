import { describe, expect, it } from 'vitest';
import path from 'node:path';
import { createHash } from 'node:crypto';

import { pdfFileName } from '../pdf-file-name.js';

const dir = '/tmp/export';

describe('pdfFileName', () => {
  it('uses id.pdf for invoices', () => {
    expect(pdfFileName('abc-123', 'invoice', dir)).toBe('abc-123.pdf');
    expect(pdfFileName('abc-123', undefined, dir)).toBe('abc-123.pdf');
  });

  it('prefixes estimates', () => {
    expect(pdfFileName('abc-123', 'estimate', dir)).toBe(
      'estimate-abc-123.pdf'
    );
  });

  it('prefixes credit notes', () => {
    expect(pdfFileName('abc-123', 'creditNote', dir)).toBe(
      'credit-note-abc-123.pdf'
    );
  });

  it.each(['', null, undefined, 1, {}])('rejects invalid id %j', id => {
    expect(() => pdfFileName(id, 'invoice', dir)).toThrow('invalid-doc-id');
  });

  it.each([
    ['a/x', 'b/x'],
    ['../x', 'x'],
    ['a\\x', 'a/x'],
    ['a'.repeat(120) + 'x', 'a'.repeat(120) + 'y'],
    ['a'.repeat(300) + 'x', 'a'.repeat(300) + 'y'],
    ['abc', 'ABC'],
    ['é', 'e\u0301'],
    ['😀', '😁'],
    ['abc.', 'abc '],
    ['x:y', 'x?y'],
    ['x\u0000y', 'xy'],
  ])(
    'keeps distinct IDs %j and %j distinct on portable filesystems',
    (a, b) => {
      const first = pdfFileName(a, 'invoice', dir);
      const second = pdfFileName(b, 'invoice', dir);
      expect(first.toLowerCase()).not.toBe(second.toLowerCase());
      expect(pdfFileName(a, 'invoice', dir)).toBe(first);
      expect(pdfFileName(b, 'invoice', dir)).toBe(second);
    }
  );

  it.each([
    '../x',
    'a/b\\c:*?"<>|',
    'a\u0000b\u001fc\u007fd',
    'abc. ',
    'CON',
    'con.txt',
    'PRN.pdf',
    'aux',
    'nul',
    'com1.txt',
    'lpt9',
    '... ',
    ' ',
    '日本😀'.repeat(100),
    'CON' + ' '.repeat(300),
    'con' + '.'.repeat(300),
    'con.' + 'x'.repeat(300),
  ])(
    'gives ID %j a portable bounded filename inside the export directory',
    id => {
      for (const type of ['invoice', 'estimate', 'creditNote']) {
        const name = pdfFileName(id, type, dir);
        expect(name).toMatch(/^[a-z0-9._-]+\.pdf$/);
        expect(name).not.toMatch(/[. ]\.pdf$/);
        expect(name).not.toMatch(
          /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i
        );
        expect(Buffer.byteLength(name, 'utf8')).toBeLessThanOrEqual(255);
        expect(path.dirname(path.resolve(dir, name))).toBe(path.resolve(dir));
      }
    }
  );

  it('reserves generated suffixes so literal IDs cannot impersonate transformed IDs', () => {
    const transformed = pdfFileName('a/b', 'invoice', dir);
    expect(transformed).toMatch(/--manta-[a-f0-9]{64}\.pdf$/);
    expect(pdfFileName(transformed.slice(0, -4), 'invoice', dir)).not.toBe(
      transformed
    );
    const mixedMarker = transformed
      .slice(0, -4)
      .replace('--manta-', '--MANTA-');
    expect(pdfFileName(mixedMarker, 'invoice', dir)).not.toBe(transformed);
  });

  it('keeps document-type prefixes distinct from literal invoice IDs', () => {
    const ids = ['abc-123', 'estimate-abc-123', 'credit-note-abc-123'];
    const names = ids.flatMap(id =>
      ['invoice', 'estimate', 'creditNote'].map(type =>
        pdfFileName(id, type, dir)
      )
    );
    expect(new Set(names).size).toBe(9);
  });

  it.each(['estimate-', 'credit-note-'])(
    'separates document types when %s repeats beyond the stem budget',
    prefix => {
      const id = prefix.repeat(40);
      const names = ['invoice', 'estimate', 'creditNote'].map(type =>
        pdfFileName(id, type, dir)
      );
      expect(new Set(names).size).toBe(3);
    }
  );

  it('keeps generated type namespaces disjoint across truncation and literal IDs', () => {
    const types = ['invoice', 'estimate', 'creditNote'];
    const ids = new Set(['abc-123', 'invoice-abc-123', 'a/b', 'CON', '日本😀']);
    for (const prefix of ['invoice-', 'estimate-', 'credit-note-']) {
      for (const count of [1, 11, 12, 15, 16, 20, 40]) {
        ids.add(prefix.repeat(count));
        ids.add(`${prefix.repeat(count)}ABC`);
        ids.add(`${prefix.repeat(count)}--manta-literal`);
      }
    }
    // Feed generated basenames back as IDs, including case variants.
    for (const type of types) {
      const literal = pdfFileName('a/b', type, dir).slice(0, -4);
      ids.add(literal);
      ids.add(literal.replace('--manta-', '--MANTA-'));
    }
    const names = [];
    for (const id of ids) {
      const digest = createHash('sha256').update(id, 'utf8').digest('hex');
      for (const type of types) {
        const name = pdfFileName(id, type, dir);
        names.push(name.toLowerCase());
        expect(name).toMatch(/^[a-z0-9._-]+\.pdf$/);
        expect(Buffer.byteLength(name)).toBeLessThanOrEqual(255);
        expect(path.dirname(path.resolve(dir, name))).toBe(path.resolve(dir));
        expect(pdfFileName(id, type, dir)).toBe(name);
        if (name.includes('--manta-')) {
          const prefix = type === 'creditNote' ? 'credit-note-' : `${type}-`;
          expect(name.startsWith(prefix)).toBe(true);
          expect(name.endsWith(`--manta-${digest}.pdf`)).toBe(true);
        }
      }
    }
    expect(new Set(names).size).toBe(ids.size * types.length);
    expect(pdfFileName('invoice-abc-123', 'invoice', dir)).toBe(
      'invoice-abc-123.pdf'
    );
  });

  it('preserves ordinary IDs at the existing length limit', () => {
    const id = 'a'.repeat(120);
    expect(pdfFileName(id, 'invoice', dir)).toBe(`${id}.pdf`);
    expect(pdfFileName(id, 'estimate', dir)).toBe(`estimate-${id}.pdf`);
    expect(pdfFileName(id, 'creditNote', dir)).toBe(`credit-note-${id}.pdf`);
  });

  it('stays inside export directory', () => {
    expect(pdfFileName('ok', 'invoice', dir)).toBe('ok.pdf');
    const resolved = path.resolve(dir, pdfFileName('ok', 'invoice', dir));
    expect(resolved.startsWith(path.resolve(dir))).toBe(true);
  });
});
