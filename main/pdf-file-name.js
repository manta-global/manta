import path from 'node:path';
import { createHash } from 'node:crypto';

const WINDOWS_RESERVED = new Set([
  'CON',
  'PRN',
  'AUX',
  'NUL',
  'COM1',
  'COM2',
  'COM3',
  'COM4',
  'COM5',
  'COM6',
  'COM7',
  'COM8',
  'COM9',
  'LPT1',
  'LPT2',
  'LPT3',
  'LPT4',
  'LPT5',
  'LPT6',
  'LPT7',
  'LPT8',
  'LPT9',
]);

const MAX_UNCHANGED_BYTES = 120;
const MAX_FILENAME_BYTES = 255;
const HASH_MARKER = '--manta-';
const SHA256_HEX_BYTES = 64;
const EXTENSION = '.pdf';

function isDeviceName(stem) {
  return WINDOWS_RESERVED.has(stem.split('.')[0].toUpperCase());
}

function portableDocumentStem(docId, prefix) {
  if (typeof docId !== 'string' || docId.length === 0) {
    throw new Error('invalid-doc-id');
  }
  // Reserve generated names and document-type prefixes in every ID namespace.
  // Only unchanged lowercase ASCII IDs can bypass the original-ID digest.
  if (
    /^[a-z0-9_-][a-z0-9._-]*$/.test(docId) &&
    !docId.endsWith('.') &&
    !isDeviceName(docId) &&
    docId.length <= MAX_UNCHANGED_BYTES &&
    !docId.includes(HASH_MARKER) &&
    !docId.startsWith('estimate-') &&
    !docId.startsWith('credit-note-')
  ) {
    return `${prefix}${docId}`;
  }

  const generatedPrefix = prefix || 'invoice-';
  const digest = createHash('sha256').update(docId, 'utf8').digest('hex');
  // All generated parts are ASCII, so their character and byte lengths agree.
  const stemBudget =
    MAX_FILENAME_BYTES -
    generatedPrefix.length -
    HASH_MARKER.length -
    SHA256_HEX_BYTES -
    EXTENSION.length;
  let stem = docId
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .slice(0, stemBudget)
    .replace(/[. ]+$/g, '');
  if (!stem) stem = 'document';
  if (isDeviceName(stem)) stem = `document-${stem}`.slice(0, stemBudget);
  return `${generatedPrefix}${stem}${HASH_MARKER}${digest}`;
}

/**
 * Ordinary lowercase IDs keep their names. Transformed IDs use their full
 * original UTF8 SHA256 digest and an explicit document-type prefix. The
 * reserved marker excludes literal IDs from all generated namespaces;
 * reserved estimate/credit prefixes keep ordinary type paths distinct.
 * Existing archived PDFs are left in place; repeat exports use this mapping.
 */
export function pdfFileName(docId, docType, exportDir) {
  const prefix =
    docType === 'estimate'
      ? 'estimate-'
      : docType === 'creditNote'
        ? 'credit-note-'
        : '';
  const fileName = `${portableDocumentStem(docId, prefix)}${EXTENSION}`;
  if (exportDir) {
    const resolved = path.resolve(exportDir, fileName);
    const root = path.resolve(exportDir);
    if (!(resolved === root || resolved.startsWith(root + path.sep))) {
      throw new Error('path-escape');
    }
  }
  return fileName;
}
