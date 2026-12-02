import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeCnic } from '../src/temporary/cnic.js';

test('CNIC normalization accepts spaces, hyphens, Urdu and Arabic digits', () => {
  assert.equal(normalizeCnic('۱۲۳۴۵-٦٧٨٩٠١٢-3'), '1234567890123');
  assert.equal(normalizeCnic('12345 6789012 3'), '1234567890123');
});
test('CNIC normalization rejects invalid lengths and characters', () => {
  for (const value of ['', '123', '12345678901234', '123456789012a', null]) assert.equal(normalizeCnic(value), null);
});
