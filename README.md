# MacroWire

MacroWire is a research prototype for an **evidence‑first macro surprise transmission graph**.  It ingests macro event calendars and realised data releases and maintains a structured graph linking those macro surprises to their downstream market effects.  The goal is to help a trader think more clearly about how information should propagate across rates, FX, sectors, commodities, factor baskets and selected single names, and to keep a record of where that propagation did or did not occur.

This repository contains a TypeScript monorepo with separate packages for core types, data providers, analysis agents, workflow orchestration, report generation, a simple API server, a background worker and a static web dashboard.  Everything is wired together to allow a one‑command smoke path, deterministic builds, and repeatable tests.  The code emphasises explicit state handling, clear separation of concerns and conservative claims.  It is not a production trading system.

## Features

* **Core types**: common enums and interfaces for macro events, transmission states, expected paths, provider results and market snapshots.
* **Data providers**: load macro events and market proxies from fixture files or, via dependency injection, from other sources.  Providers wrap results in a `ProviderResult` capturing source, timestamps, confidence levels and warnings.
* **Agents**: modular analysis components including a macro interpreter (maps events to expected sectors), a cross‑asset analyst (evaluates realised market reactions) and a synthesis lead (summarises transmissions into a narrative).  Agents return structured `AgentArtifact`s with rationale and confidence scores.
* **Workflow orchestration**: the `MacroWorkflow` ties providers and agents together.  It fetches data, runs each agent in sequence, builds an in‑memory ledger of past runs, and exposes the latest analysis for consumers.
* **Reports**: functions to generate a morning note or watchlist‑specific implications from a workflow result or ledger.
* **API server**: a lightweight HTTP server (no external dependencies) that exposes endpoints to run the workflow, retrieve the current state, fetch the morning note, and view the run history.  It also serves a static HTML dashboard.
* **Worker**: a simple daemon that periodically runs the workflow and logs the resulting note.  The interval can be configured via environment variables.
* **Static web dashboard**: a minimal front‑end that lets users trigger a run and view the current morning note from the browser.
* **Tests**: a custom Node.js test runner covering provider behaviour, agent logic, workflow orchestration and report generation.  Hostile fixtures exercise error handling and low confidence paths.
* **CI**: a GitHub Actions workflow runs `npm ci`, builds the TypeScript packages, runs tests, performs a smoke run and executes a hygiene check.

## Repository structure

```
├── packages            # Reusable library packages
│   ├── core            # Shared type definitions
│   ├── data            # Functions to load fixture data
│   ├── providers       # Data provider interfaces and fixture implementations
│   ├── agents          # Macro interpreter, cross‑asset analyst and synthesis agents
│   ├── workflows       # Macro workflow orchestrator and ledger
│   ├── reports         # Functions to generate notes and ledger reports
│   ├── server          # Express API server
│   └── worker          # Background worker that schedules workflow runs
├── apps                # Front‑end applications
│   └── web             # Static web dashboard (HTML/JS copied on build)
├── fixtures            # Example data used by the default providers
│   ├── raw             # Valid events and proxies
│   └── hostile         # Malformed files to test robustness
├── tests               # Legacy Jest tests (not used by default; the project uses a custom runner)
├── scripts             # Utility scripts (smoke test, hygiene checker)
├── .github/workflows   # Continuous integration configuration
├── .env.example        # Sample environment variables
├── PRODUCT.md          # Product definition
├── AGENTS.md           # Operational guidance for agents and repo hygiene
└── README.md           # This file
```

## Getting started

### Prerequisites

* Node.js (LTS) and npm.  The project uses a strict TypeScript build and requires `npm ci` to install exact versions.

### Installation

Clone the repository (or extract the ZIP produced by the build) and install dependencies:

```bash
rm -rf node_modules
npm ci
```

### Building

Compile all TypeScript packages into JavaScript:

```bash
npm run build
```

The compiled code appears under each package’s `dist/` directory.  Nothing in `src/` is generated.

### Running tests

MacroWire ships with a custom test runner implemented in `scripts/run-tests.js`.  It loads the compiled modules from `dist/`, exercises the providers on valid and hostile fixtures, checks agent mappings and evaluations, runs the workflow end‑to‑end, and verifies report generation.  To run the tests:

```bash
npm test
```

### Smoke test

The smoke path runs the compiled workflow once using the default fixtures and prints the resulting morning note.  It exercises the entire pipeline end‑to‑end and is used by the CI pipeline.

```bash
npm run smoke
```

### Starting the server

First, build the packages as above.  Then start the API server:

```bash
npm start
```

By default, the server listens on port `3000`.  Navigate to `http://localhost:3000/` to open the static dashboard.  You can trigger a run via the `/run` endpoint or by clicking the **Run Pipeline** button in the dashboard.  Additional API endpoints include:

* `GET /run`: execute the workflow once and update the internal state.
* `GET /state`: return the latest events, market snapshot, expected paths, realised edges and note.
* `GET /note`: return the latest morning note; accepts an optional `watchlist` query parameter (comma‑separated) to produce a watchlist‑specific summary.
* `GET /ledger`: return a report of prior runs in the ledger.
* `GET /health`: basic health check.

### Background worker

The worker package schedules repeated runs of the workflow at a configurable interval.  After building the packages you can start it via:

```bash
npm --workspace=@macrowire/worker run start
```

The interval can be set with the `WORKER_INTERVAL_MS` environment variable (default 60 000 ms).

## Environment variables

Configuration is provided exclusively through environment variables.  See `.env.example` for a list of supported variables.  You can create a `.env` file in the project root to override defaults during development.

## Docker

A `Dockerfile` is provided to run MacroWire in a container.  It performs a clean installation, builds the packages, and starts the API server.  You can build and run it as follows:

```bash
docker build -t macrowire .
docker run -p 3000:3000 macrowire
```

## Limitations

MacroWire is a research demonstration, not a production trading system.  It relies on static heuristics to map macro events to sectors and uses simple threshold rules to classify transmission strength.  It does **not** establish causal relationships; it simply describes observed correlations between macro surprises and market proxies.  All results should be interpreted cautiously.  Do not use this software to make investment decisions.

## License

This project is provided for research and educational purposes.  No commercial license is granted.