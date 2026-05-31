import http from 'http';
import { URL } from 'url';
// Patch Node's module resolution to allow runtime resolution of our internal
// package aliases (e.g. '@macrowire/core'). When the compiled server is
// executed with `node dist/index.js`, Node does not know how to resolve
// these aliases because there are no corresponding entries in node_modules.
// We intercept the resolution process and map '@macrowire/<pkg>' to the
// compiled output under packages/<pkg>/dist/index.js. This logic only
// affects the server runtime and is safe in this context.
// Dynamically import the Node module system and define any type to avoid
// TypeScript errors. We access a private API (_resolveFilename) to override
// module resolution. This is safe in our controlled environment and
// necessary to resolve our internal package aliases at runtime.
// eslint-disable-next-line @typescript-eslint/no-var-requires
const Module: any = require('module');
// eslint-disable-next-line @typescript-eslint/no-var-requires
const serverPath = require('path');
const originalResolve: any = Module._resolveFilename;
Module._resolveFilename = function (request: string, parent: any, isMain: boolean, options: any) {
  if (request.startsWith('@macrowire/')) {
    const parts = request.split('/');
    const pkg = parts[1];
    // __dirname is packages/server/dist. We need to go up two levels to
    // packages/<pkg>/dist/index.js
    return serverPath.join(__dirname, '..', '..', pkg, 'dist', 'index.js');
  }
  return originalResolve.call(this, request, parent, isMain, options);
};
import fs from 'fs';
import path from 'path';

// Import our internal modules using package aliases. These imports refer to
// compiled JavaScript when run after build. During TypeScript compilation
// the paths are resolved via tsconfig paths.
import { FixtureMacroProvider, FixtureMarketProvider } from '@macrowire/providers';
import { MacroWorkflow } from '@macrowire/workflows';
import {
  generateMorningNote,
  generateWatchlistImplications,
  generateLedgerReport
} from '@macrowire/reports';

// Environment variables
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

// Initialize providers and workflow. The data package respects DATA_DIR for fixtures.
const macroProvider = new FixtureMacroProvider();
const marketProvider = new FixtureMarketProvider();
const workflow = new MacroWorkflow(macroProvider, marketProvider);

// Application state: track last run result
let lastRun: Awaited<ReturnType<MacroWorkflow['run']>> | null = null;

// Helper to serve static files from the front-end build. If the file does not exist,
// return undefined. This function is synchronous because the files are small and
// only used in a demo context.
function serveStaticFile(relPath: string): string | undefined {
  const frontendDir = path.join(__dirname, '..', '..', 'apps', 'web', 'dist');
  const filePath = path.join(frontendDir, relPath);
  if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
    return fs.readFileSync(filePath, 'utf8');
  }
  return undefined;
}

// Main HTTP request handler. Routes requests based on the pathname.
async function requestHandler(req: http.IncomingMessage, res: http.ServerResponse) {
  const host = req.headers.host || 'localhost';
  const parsedUrl = new URL(req.url || '/', `http://${host}`);
  const pathname = parsedUrl.pathname;

  // CORS headers to allow simple cross-origin requests in demo scenarios
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Content-Type', 'application/json');

  try {
    if (pathname === '/health') {
      res.statusCode = 200;
      res.end(JSON.stringify({ status: 'ok' }));
      return;
    }
    if (pathname === '/run') {
      const result = await workflow.run();
      lastRun = result;
      res.statusCode = 200;
      res.end(JSON.stringify({ message: 'Workflow executed', timestamp: result.timestamp }));
      return;
    }
    if (pathname === '/state') {
      if (!lastRun) {
        res.statusCode = 400;
        res.end(JSON.stringify({ error: 'No workflow run yet' }));
        return;
      }
      res.statusCode = 200;
      res.end(
        JSON.stringify({
          timestamp: lastRun.timestamp,
          events: lastRun.events.value,
          snapshot: lastRun.snapshot.value,
          expectedPaths: lastRun.analysis.expected.value,
          realisedEdges: lastRun.analysis.realised.value,
          note: lastRun.note.value
        })
      );
      return;
    }
    if (pathname === '/note') {
      if (!lastRun) {
        res.statusCode = 400;
        res.end(JSON.stringify({ error: 'No workflow run yet' }));
        return;
      }
      // Parse watchlist from query parameters
      const watchlistParam = parsedUrl.searchParams.get('watchlist');
      if (watchlistParam) {
        const watchlist = watchlistParam
          .split(',')
          .map(s => s.trim())
          .filter(s => s.length > 0);
        const summary = generateWatchlistImplications(lastRun, watchlist);
        res.statusCode = 200;
        res.end(JSON.stringify({ timestamp: lastRun.timestamp, watchlist, summary }));
      } else {
        res.statusCode = 200;
        res.end(JSON.stringify({ timestamp: lastRun.timestamp, note: generateMorningNote(lastRun) }));
      }
      return;
    }
    if (pathname === '/ledger') {
      const ledger = workflow.getLedger();
      const report = generateLedgerReport(ledger);
      res.statusCode = 200;
      res.end(JSON.stringify({ entries: ledger.length, report }));
      return;
    }

    // Fall back to serving the front-end files. If the path is '/', serve index.html.
    const filePath = pathname === '/' ? 'index.html' : pathname.slice(1);
    const contents = serveStaticFile(filePath);
    if (contents !== undefined) {
      // Attempt to guess content type; only handle html/css/js minimally
      const ext = path.extname(filePath);
      if (ext === '.html') {
        res.setHeader('Content-Type', 'text/html');
      } else if (ext === '.css') {
        res.setHeader('Content-Type', 'text/css');
      } else if (ext === '.js') {
        res.setHeader('Content-Type', 'application/javascript');
      }
      res.statusCode = 200;
      res.end(contents);
      return;
    }

    // Not found
    res.statusCode = 404;
    res.end(JSON.stringify({ error: 'Not found' }));
  } catch (err: unknown) {
    res.statusCode = 500;
    res.end(JSON.stringify({ error: (err as Error).message }));
  }
}

// Start the server. Optionally run the workflow once at startup if AUTO_RUN is set.
async function start() {
  if (process.env.AUTO_RUN) {
    try {
      lastRun = await workflow.run();
      // eslint-disable-next-line no-console
      console.log('Initial workflow executed at startup');
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error('Failed initial run:', err);
    }
  }
  const server = http.createServer((req, res) => {
    requestHandler(req, res);
  });
  server.listen(PORT, () => {
    // eslint-disable-next-line no-console
    console.log(`MacroWire server listening on port ${PORT}`);
  });
}

start().catch(err => {
  // eslint-disable-next-line no-console
  console.error(err);
});