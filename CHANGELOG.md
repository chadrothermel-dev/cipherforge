# Changelog

All notable changes to **CipherForge** will be documented in this file.

## [1.0.0] - 2026-12-17

### Added
- Initial release of **CipherForge** cross-platform animated password generator.
- **Cryptographically Secure Generator (`src/generator.js`)**:
  - Unbiased CSPRNG using `crypto.getRandomValues` with rejection sampling.
  - Three generation modes: **Quantum Random**, **Tech Passphrase**, and **Pronounceable**.
  - Ambiguous character exclusion (`0`, `1`, `I`, `O`, `l`, `o`, `|`).
  - Live entropy calculation (bits), strength rating, and 100B guesses/sec crack-time estimator.
- **Techy Animation & Audio (`src/renderer.js`)**:
  - Four selectable HTML5 Canvas visual FX modes: *Cyber Decrypt*, *Quantum Collapse*, *Reactor Core*, and *Terminal Breach*.
  - Reactive matrix/particle background canvas.
  - Character-by-character scramble-and-lock display with three speed presets (*Turbo*, *Standard*, *Dramatic*).
  - Toggleable Web Audio API synth sound effects.
- **Security & UX (`src/main.js`, `src/preload.js`)**:
  - Context-isolated Electron architecture with strict CSP.
  - 30-second clipboard auto-clear countdown bar.
  - In-memory-only session buffer with mask/reveal toggle and one-click purge.
- **CI/CD & Cross-Platform Packaging (`.github/workflows/release.yml`)**:
  - Automated unit test execution (`npm test`).
  - Automated Windows (`.exe` NSIS & Portable), macOS (`.dmg` & `.zip` for x64/arm64), and Linux (`.AppImage` & `.deb`) builds on every push to `main`.
  - Automatic GitHub Release asset updates on the `latest` release tag.
