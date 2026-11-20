import { describe, expect, it } from 'vitest';
import { isValidEmail } from '../emailAddress.js';

describe('single mail-safe email address', () => {
  it.each([
    'user@example.com',
    'billing+accounts@example.com',
    '  billing+accounts@example.com  ',
  ])('accepts %s', email => {
    expect(isValidEmail(email)).toBe(true);
  });
  it.each([
    '',
    ' ',
    'missing-at',
    '@example.com',
    'local@',
    'a@example.com,b@example.com',
    'a@example.com;b@example.com',
    'a b@example.com',
    'a\nb@example.com',
    'a\rb@example.com',
    '\r\na@example.com',
    'a@example.com\r\n',
    'a@example.com?subject=x',
    'a&b@example.com',
    'a#b@example.com',
    '<a@example.com>',
    '"a"@example.com',
    null,
    undefined,
    123,
  ])('rejects %s', email => {
    expect(isValidEmail(email)).toBe(false);
  });
});
