const test = require('node:test');
const assert = require('node:assert/strict');
const Gen = require('../src/generator');

test('randomInt returns values within [0, max)', () => {
  for (let i = 0; i < 200; i++) {
    const val = Gen.randomInt(10);
    assert.ok(Number.isInteger(val) && val >= 0 && val < 10);
  }
  assert.equal(Gen.randomInt(1), 0);
  assert.throws(() => Gen.randomInt(0));
  assert.throws(() => Gen.randomInt(-5));
});

test('quantum random password respects length and character classes', () => {
  const res = Gen.generate({
    mode: 'quantum',
    length: 24,
    uppercase: true,
    lowercase: true,
    numbers: true,
    symbols: true
  });

  assert.equal(res.password.length, 24);
  assert.match(res.password, /[A-Z]/);
  assert.match(res.password, /[a-z]/);
  assert.match(res.password, /[0-9]/);
  assert.match(res.password, /[^a-zA-Z0-9]/);
  assert.ok(res.entropyBits > 100);
  assert.equal(res.rating, 'QUANTUM-SAFE');
});

test('excludeAmbiguous removes 0, 1, I, O, l, o, |', () => {
  for (let i = 0; i < 25; i++) {
    const res = Gen.generate({
      mode: 'quantum',
      length: 40,
      uppercase: true,
      lowercase: true,
      numbers: true,
      symbols: true,
      excludeAmbiguous: true
    });
    assert.doesNotMatch(res.password, /[01IOlo|]/);
  }
});

test('throws when all character sets are disabled', () => {
  assert.throws(() => {
    Gen.generate({
      mode: 'quantum',
      uppercase: false,
      lowercase: false,
      numbers: false,
      symbols: false
    });
  });
});

test('passphrase mode generates requested word count and separator', () => {
  const res = Gen.generate({
    mode: 'passphrase',
    wordCount: 5,
    separator: '_',
    capitalize: true,
    addNumber: true
  });

  const parts = res.password.split('_');
  assert.equal(parts.length, 5);
  assert.match(res.password, /\d{2}/);
  assert.ok(res.entropyBits > 30);
});

test('pronounceable mode generates requested length', () => {
  const res = Gen.generate({
    mode: 'pronounceable',
    length: 16,
    numbers: true,
    symbols: true
  });
  assert.equal(res.password.length, 16);
});
