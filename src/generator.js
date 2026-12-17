(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.CipherForgeGen = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const CHARSETS = {
    uppercase: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
    lowercase: 'abcdefghijklmnopqrstuvwxyz',
    numbers: '0123456789',
    symbols: '!@#$%^&*()-_=+[]{}|;:,.<>?/~'
  };

  const AMBIGUOUS = new Set(['0', '1', 'I', 'O', 'l', 'o', '|']);

  const TECH_WORDS = [
    'cipher', 'quantum', 'matrix', 'nebula', 'photon', 'vertex', 'vector', 'beacon',
    'kernel', 'daemon', 'socket', 'packet', 'buffer', 'router', 'subnet', 'proxy',
    'crypto', 'hash', 'ledger', 'nexus', 'prism', 'pulse', 'signal', 'orbit',
    'cobalt', 'argon', 'xenon', 'neon', 'titan', 'helios', 'aegis', 'sentinel',
    'vortex', 'zenith', 'apex', 'nova', 'aurora', 'eclipse', 'quasar', 'pulsar',
    'binary', 'hex', 'octal', 'qubit', 'logic', 'gate', 'circuit', 'relay',
    'turret', 'shield', 'vault', 'enclave', 'sandbox', 'bridge', 'tunnel', 'mesh',
    'lambda', 'sigma', 'delta', 'omega', 'alpha', 'gamma', 'theta', 'epsilon',
    'spark', 'flare', 'arc', 'flux', 'surge', 'drift', 'shift', 'glide',
    'chrome', 'steel', 'carbon', 'silicon', 'graphene', 'quartz', 'obsidian', 'jade',
    'frost', 'ember', 'storm', 'thunder', 'comet', 'meteor', 'astro', 'lunar',
    'cyber', 'synth', 'glitch', 'pixel', 'voxel', 'shader', 'render', 'compile',
    'script', 'module', 'thread', 'async', 'stack', 'heap', 'cache', 'index',
    'anchor', 'compass', 'horizon', 'summit', 'canyon', 'ridge', 'glacier', 'fjord'
  ];

  const CONSONANTS = 'bcdfghjklmnpqrstvwxz';
  const VOWELS = 'aeiouy';

  function getCrypto() {
    if (typeof globalThis !== 'undefined' && globalThis.crypto && typeof globalThis.crypto.getRandomValues === 'function') {
      return globalThis.crypto;
    }
    if (typeof require === 'function') {
      const nodeCrypto = require('crypto');
      if (nodeCrypto.webcrypto) {
        return nodeCrypto.webcrypto;
      }
    }
    throw new Error('No cryptographically secure random number generator available.');
  }

  /**
   * Unbiased random integer in [0, max) using rejection sampling.
   */
  function randomInt(max) {
    if (!Number.isInteger(max) || max <= 0) {
      throw new Error(`randomInt: max must be a positive integer, got ${max}`);
    }
    if (max === 1) return 0;

    const cryptoObj = getCrypto();
    const range = 0x100000000; // 2^32
    const limit = range - (range % max);
    const buf = new Uint32Array(1);

    let val;
    do {
      cryptoObj.getRandomValues(buf);
      val = buf[0];
    } while (val >= limit);

    return val % max;
  }

  function shuffleArray(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = randomInt(i + 1);
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  function filterAmbiguous(str, excludeAmbiguous) {
    if (!excludeAmbiguous) return str;
    return Array.from(str).filter((ch) => !AMBIGUOUS.has(ch)).join('');
  }

  function generateRandomPassword(options = {}) {
    const length = Math.max(4, Math.min(128, Number(options.length) || 20));
    const useUpper = options.uppercase !== false;
    const useLower = options.lowercase !== false;
    const useNumbers = options.numbers !== false;
    const useSymbols = options.symbols !== false;
    const excludeAmbiguous = Boolean(options.excludeAmbiguous);

    const activePools = [];
    if (useUpper) activePools.push(filterAmbiguous(CHARSETS.uppercase, excludeAmbiguous));
    if (useLower) activePools.push(filterAmbiguous(CHARSETS.lowercase, excludeAmbiguous));
    if (useNumbers) activePools.push(filterAmbiguous(CHARSETS.numbers, excludeAmbiguous));
    if (useSymbols) activePools.push(filterAmbiguous(CHARSETS.symbols, excludeAmbiguous));

    if (activePools.length === 0 || activePools.some((p) => p.length === 0)) {
      throw new Error('At least one character set must be enabled.');
    }

    const combinedPool = activePools.join('');
    const chars = [];

    // Guarantee at least one character from each enabled set (when length allows)
    for (let i = 0; i < activePools.length && chars.length < length; i++) {
      const pool = activePools[i];
      chars.push(pool[randomInt(pool.length)]);
    }

    while (chars.length < length) {
      chars.push(combinedPool[randomInt(combinedPool.length)]);
    }

    shuffleArray(chars);
    return {
      password: chars.join(''),
      poolSize: combinedPool.length,
      mode: 'quantum'
    };
  }

  function generatePassphrase(options = {}) {
    const wordCount = Math.max(3, Math.min(10, Number(options.wordCount) || 4));
    const separator = typeof options.separator === 'string' ? options.separator : '-';
    const capitalize = options.capitalize !== false;
    const addNumber = options.addNumber !== false;

    const words = [];
    for (let i = 0; i < wordCount; i++) {
      let w = TECH_WORDS[randomInt(TECH_WORDS.length)];
      if (capitalize) {
        w = w.charAt(0).toUpperCase() + w.slice(1);
      }
      words.push(w);
    }

    if (addNumber) {
      const num = randomInt(90) + 10; // 10..99
      const targetIdx = randomInt(words.length);
      words[targetIdx] = `${words[targetIdx]}${num}`;
    }

    const entropyBits = wordCount * Math.log2(TECH_WORDS.length) + (addNumber ? Math.log2(90 * wordCount) : 0);

    return {
      password: words.join(separator),
      poolSize: TECH_WORDS.length,
      entropyBitsOverride: entropyBits,
      mode: 'passphrase'
    };
  }

  function generatePronounceable(options = {}) {
    const length = Math.max(8, Math.min(64, Number(options.length) || 16));
    const addNumber = options.numbers !== false;
    const addSymbol = options.symbols !== false;

    let result = '';
    let useConsonant = randomInt(2) === 0;
    while (result.length < length) {
      const src = useConsonant ? CONSONANTS : VOWELS;
      let ch = src[randomInt(src.length)];
      if (randomInt(4) === 0) {
        ch = ch.toUpperCase();
      }
      result += ch;
      useConsonant = !useConsonant;
    }

    const chars = Array.from(result.slice(0, length));
    if (addNumber && length >= 6) {
      const pos = randomInt(chars.length);
      chars[pos] = String(randomInt(10));
    }
    if (addSymbol && length >= 8) {
      const syms = '!@#$%&*?';
      const pos = randomInt(chars.length);
      chars[pos] = syms[randomInt(syms.length)];
    }

    return {
      password: chars.join(''),
      poolSize: 32,
      mode: 'pronounceable'
    };
  }

  function generate(options = {}) {
    const mode = options.mode || 'quantum';
    let genResult;

    if (mode === 'passphrase') {
      genResult = generatePassphrase(options);
    } else if (mode === 'pronounceable') {
      genResult = generatePronounceable(options);
    } else {
      genResult = generateRandomPassword(options);
    }

    const analysis = analyzeStrength(genResult.password, genResult.poolSize, genResult.entropyBitsOverride);
    return {
      password: genResult.password,
      mode: genResult.mode,
      ...analysis
    };
  }

  function analyzeStrength(password, poolSizeHint, entropyOverride) {
    let poolSize = poolSizeHint || 0;
    if (!poolSize) {
      if (/[a-z]/.test(password)) poolSize += 26;
      if (/[A-Z]/.test(password)) poolSize += 26;
      if (/[0-9]/.test(password)) poolSize += 10;
      if (/[^a-zA-Z0-9]/.test(password)) poolSize += 30;
      if (poolSize === 0) poolSize = 26;
    }

    const entropyBits = typeof entropyOverride === 'number'
      ? Math.round(entropyOverride * 10) / 10
      : Math.round(password.length * Math.log2(poolSize) * 10) / 10;

    // Assume 100 billion guesses/sec (1e11) offline cracking cluster
    const guessesPerSec = 1e11;
    const totalCombinations = Math.pow(2, entropyBits);
    const secondsToCrack = totalCombinations / (2 * guessesPerSec);

    let crackTime;
    if (secondsToCrack < 1) {
      crackTime = 'Instant';
    } else if (secondsToCrack < 60) {
      crackTime = `${Math.round(secondsToCrack)} sec`;
    } else if (secondsToCrack < 3600) {
      crackTime = `${Math.round(secondsToCrack / 60)} min`;
    } else if (secondsToCrack < 86400) {
      crackTime = `${Math.round(secondsToCrack / 3600)} hours`;
    } else if (secondsToCrack < 31536000) {
      crackTime = `${Math.round(secondsToCrack / 86400)} days`;
    } else if (secondsToCrack < 31536000 * 1000) {
      crackTime = `${Math.round(secondsToCrack / 31536000)} years`;
    } else if (secondsToCrack < 31536000 * 1e6) {
      crackTime = `${Math.round(secondsToCrack / (31536000 * 1000))}k years`;
    } else if (secondsToCrack < 31536000 * 1e9) {
      crackTime = `${Math.round(secondsToCrack / (31536000 * 1e6))}M years`;
    } else {
      crackTime = 'Heat death of universe';
    }

    let rating = 'WEAK';
    let score = 20;
    if (entropyBits >= 110) {
      rating = 'QUANTUM-SAFE';
      score = 100;
    } else if (entropyBits >= 80) {
      rating = 'FORTRESS';
      score = 88;
    } else if (entropyBits >= 60) {
      rating = 'STRONG';
      score = 72;
    } else if (entropyBits >= 40) {
      rating = 'MODERATE';
      score = 48;
    }

    return {
      entropyBits,
      crackTime,
      rating,
      score
    };
  }

  return {
    CHARSETS,
    TECH_WORDS,
    randomInt,
    generate,
    generateRandomPassword,
    generatePassphrase,
    generatePronounceable,
    analyzeStrength
  };
}));
