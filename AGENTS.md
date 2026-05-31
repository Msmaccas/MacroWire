# Operational guide for MacroWire agents

MacroWire uses a multi‑agent architecture to transform macro surprises into structured insights.  This document describes how to run and maintain the application, enforce hygiene rules, and understand the limitations of the agents.  It is intended for developers and operators of this repository.

## Installation

Clone the repository (or extract the provided archive) and perform a clean installation:

```bash
rm -rf node_modules
npm ci
```

Never run `npm install` on a partial or dirty tree.  Always start from a clean slate to avoid leaking globally installed packages.

## Build

Compile all TypeScript packages into distributable JavaScript:

```bash
npm run build
```

This command invokes `tsc -b` with project references, ensuring that each package is compiled in the correct order.  It emits output into each package’s `dist` directory.  The build must not produce any files outside of `dist/`.  If you find compiled `.js`, `.js.map` or `.d.ts` files in `src/`, fix the configuration before committing.

## Tests

Run the built‑in test runner to verify that providers, agents, workflows and reports behave as expected:

```bash
npm test
```

The test runner lives in `scripts/run-tests.js`.  It does not rely on any external testing framework; instead it imports the compiled modules from the `dist` folders, exercises the providers on valid and invalid fixtures, ensures that agents map and evaluate transmissions correctly, runs an integration workflow end‑to‑end, and verifies that reports are generated.  When you extend the project (e.g. by adding new providers or agents), add further assertions to this script to ensure comprehensive coverage.

## Smoke test

Run the end‑to‑end smoke path using compiled code:

```bash
npm run smoke
```

This script imports the compiled provider, workflow and report modules from the `dist` folders, executes a single run of the pipeline using the default fixtures, and prints a morning note summarising the strongest and weakest transmissions.  The smoke path must succeed without throwing exceptions.

## Starting the API server

After building the packages you can launch the API server:

```bash
npm start
```

The server listens on the port defined in the `PORT` environment variable (default 3000).  You can access the health check at `/health`, run the pipeline via `/run`, inspect the state via `/state`, fetch the note via `/note`, and view the ledger via `/ledger`.  The root of the server serves a simple HTML dashboard.

## Hygiene checks

Run the hygiene script to ensure that no compiled artifacts or secrets are committed:

```bash
npm run hygiene
```

This script searches for compiled JavaScript, source maps and type declaration files inside `src` directories, `.tsbuildinfo` files, and obvious placeholder secrets (for example, strings like “example API key” or “insert secret”).  If any are found, it prints an error and exits with a non‑zero status.  The CI workflow runs the hygiene script after building and testing.

## Done criteria

MacroWire is considered “done” for a given milestone when:

- All TypeScript packages compile with no `any` or `@ts-ignore` escapes.
- Providers gracefully handle malformed or missing data, returning appropriate confidence levels and warnings.
- Agents return typed artifacts with rationales, confidence scores, and clearly stated next actions when manual review is needed.
- The smoke path executes end‑to‑end without failures and produces a human‑readable note.
- The server starts successfully and responds to all API endpoints.
- All tests pass on clean install and build.
- The hygiene script reports no issues.
- You have not overclaimed capabilities: the product clearly states that correlations are not causal and that results are for research purposes only.

## Do not overclaim

MacroWire is a learning tool.  It uses static heuristics and simple thresholds to classify transmission strength; it does not perform statistical inference, causality analysis or machine learning.  It is not a trading model.  You must not claim that it predicts market moves, guarantees returns or provides investment advice.  All outputs should be interpreted with scepticism and used only for educational or exploratory purposes.