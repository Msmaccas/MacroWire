# MacroWire Demo

This document outlines how to demonstrate MacroWire to an audience of prospective users or collaborators.  The goal of the demo is to show how macro surprises propagate through the system and how the resulting insights can help a user think about cross‑asset relationships.  It is **not** meant to convince anyone that MacroWire can predict market moves or provide trading signals.

## Prerequisites

1. You have cloned or extracted the MacroWire repository.
2. Node.js and npm are installed.
3. The project has been installed and built using:
   ```bash
   rm -rf node_modules
   npm ci
   npm run build
   ```

## Running the smoke path

The simplest way to show MacroWire in action is to run the smoke test.  This script uses the compiled code in `dist/` to perform a single analysis cycle on the default fixture data and prints the resulting morning note.

```bash
npm run smoke
```

The output looks like this:

```
--- MacroWire Smoke Test Output ---
Timestamp: 2023-01-10T16:00:00.000Z
Morning Note:

Strong transmissions: Tech reacted -0.04, Energy reacted 0.05, Airlines reacted -0.06, Energy reacted 0.05. Weak transmissions: Consumer Discretionary moved slightly (0.02), Utilities moved slightly (-0.01).
```

Explain to the audience that the note summarises which sectors reacted strongly or weakly to the macro surprises embedded in the fixtures (a CPI surprise, a labour surprise and an oil shock).  Emphasise that the mapping is based on static heuristics and does not claim causality.

## Using the API server

To demonstrate interactive functionality, start the API server:

```bash
npm start
```

Navigate to `http://localhost:3000/` in a browser.  The simple dashboard page allows you to trigger the pipeline by clicking **Run Pipeline**.  It then updates the page with the latest morning note.

Alternatively, use curl to interact with the API directly:

```bash
curl -s http://localhost:3000/run     # execute the workflow
curl -s http://localhost:3000/state   # inspect events, snapshot, expected paths and realised edges
curl -s http://localhost:3000/note    # retrieve the latest note
curl -s http://localhost:3000/ledger  # view the run history
```

You can pass a comma‑separated watchlist to the `/note` endpoint to see watchlist‑specific implications:

```bash
curl -s "http://localhost:3000/note?watchlist=Tech,Energy,Airlines"
```

## Showing the worker

If you want to demonstrate continuous ingestion, start the worker in a separate terminal:

```bash
npm --workspace=@macrowire/worker run start
```

It will run the workflow at the interval defined by the `WORKER_INTERVAL_MS` environment variable (default one minute) and log the resulting note.  You can show how the ledger grows over time by visiting `/ledger` on the server.

## Explaining the limitations

Always conclude the demo by reminding the audience that MacroWire is a prototype.  It uses hard‑coded mappings from macro events to sectors and simple threshold rules to classify reactions.  It does not perform statistical analysis, machine learning or causality inference.  The outputs are intended to encourage disciplined thinking about transmission mechanisms, not to generate trading signals.