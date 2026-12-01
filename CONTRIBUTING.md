# Contributing to Zawit

Contributions are welcome! Zawit is built around simplicity, zero runtime dependencies, security by default, and clean modular JavaScript.

## Local Setup

1. Clone the repository (requires Node.js >= 18.11.0):
   ```bash
   git clone https://github.com/kacalayar/Zawit-Framework.git
   cd Zawit-Framework
   ```
2. Run the test suite:
   ```bash
   npm test
   ```

## Guidelines

- **Zero dependencies**: Do not add runtime or test dependencies to `package.json`. Use Node.js built-in modules (`node:http`, `node:fs`, `node:test`, `node:assert/strict`).
- **Modular structure**: Keep core, routing, middleware, SEO, adapters, and CLI cleanly separated.
- **Security & Tests**: Any new feature, parser, or middleware must include tests in `tests/`.
