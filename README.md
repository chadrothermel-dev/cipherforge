# CipherForge

**CipherForge** is a Windows desktop password generator with real-time, techy HTML5 Canvas animations, Web Audio synth feedback, and cryptographically secure random number generation (CSPRNG).

Built with **Electron**, **HTML5 Canvas**, **Web Crypto API**, and **Web Audio API**, it packages into both a Windows installer and a standalone portable `.exe`.

---

## Features

- **4 Techy Animation Engines**
  - **Cyber Decrypt**: Oscilloscope waveform + laser scanline with character-by-character matrix scramble-and-lock.
  - **Quantum Collapse**: Orbiting qubit rings with superposition glyphs that collapse into final characters.
  - **Reactor Core**: Spinning hexagonal plasma core with arc lightning and particle bursts.
  - **Terminal Breach**: Live hex-dump entropy stream (`0x... [XOR_MIXING]`) locking characters into place.
- **3 Generation Modes**
  - **Quantum Random**: Unbiased CSPRNG (`crypto.getRandomValues` with rejection sampling) guaranteeing at least one character from each enabled set.
  - **Tech Passphrase**: Diceware-style tech/cyber word generator with configurable word count, separators, capitalization, and numeric injection.
  - **Pronounceable**: Alternating consonant/vowel syllable generator with optional numbers and symbols.
- **Security-First Design**
  - Zero disk persistence — session history lives strictly in RAM and can be purged with one click.
  - **30-second Clipboard Auto-Clear** countdown after copying.
  - Live **Entropy Meter** (bits of entropy, strength rating, and estimated crack time against a 100B guesses/sec cluster).
- **Optional Cyber Synth Audio**
  - Pure Web Audio API oscillator sound effects (mute/unmute toggle in the top bar).

---

## Installation (Windows)

Pre-built Windows executables are automatically built and published to the [**GitHub Releases**](../../releases/latest) page on every push to `main`:

| Type | File | Notes |
| --- | --- | --- |
| **Windows Installer** | `CipherForge-Setup-<version>-x64.exe` | Standard NSIS installer |
| **Windows Portable** | `CipherForge-Portable-<version>-x64.exe` | Standalone portable `.exe` (no install needed) |

> **Note for Windows SmartScreen**: Because community builds are not signed with a paid EV code-signing certificate, Windows SmartScreen may show a prompt on first launch. Click **More info** -> **Run anyway**.

---

## Architecture & Code Overview

```text
cipherforge/
├── .github/workflows/
│   └── release.yml        # CI/CD: runs tests, builds Win/Mac/Linux installers, updates Release
├── build/
│   └── icon.png           # 512x512 app icon used by electron-builder
├── src/
│   ├── main.js            # Electron main process (window lifecycle, secure IPC clipboard)
│   ├── preload.js         # Context-isolated bridge exposing clipboard & version APIs
│   ├── generator.js       # Unbiased CSPRNG, passphrase/pronounceable modes, entropy analyzer
│   ├── index.html         # Application UI structure & CSP headers
│   ├── styles.css         # Cyber-terminal dark theme & character lock animations
│   └── renderer.js        # Canvas FX engines, Web Audio synth, UI state & history buffer
├── tests/
│   └── generator.test.js  # Node.js built-in test suite for CSPRNG & entropy logic
├── CHANGELOG.md           # Version history and notable changes
└── package.json           # Dependencies, scripts, and electron-builder targets
```

---

## Local Development

### Prerequisites
- [Node.js](https://nodejs.org/) 20+ (tested on Node 26)

### Run Locally
```bash
git clone https://github.com/chadrothermel-dev/cipherforge.git
cd cipherforge
npm install
npm start
```

### Run Unit Tests
```bash
npm test
```

### Build Windows Executables Locally
```bash
npm run build:win    # Outputs Setup & Portable .exe into dist/
```

---

## CI/CD Pipeline

The GitHub Actions workflow in [.github/workflows/release.yml](.github/workflows/release.yml) runs automatically on every push to `main` (and on `v*` tags):
1. **Test**: Executes `npm test` on Ubuntu.
2. **Windows Build**: Runs `electron-builder --win` on `windows-latest` to produce both `CipherForge-Setup-<version>-x64.exe` and `CipherForge-Portable-<version>-x64.exe`.
3. **Auto-Updated Release**: Uploads and overwrites the `.exe` assets on the `latest` GitHub Release so the download links always reflect the newest commit.

---

## Changelog

See [CHANGELOG.md](CHANGELOG.md) for a full list of releases and changes.
