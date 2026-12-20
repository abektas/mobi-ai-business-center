import { createServer, type IncomingMessage, type ServerResponse, type Server } from 'node:http';

const PORT = Number(process.env['PORT'] || 8080);
const NODE_ENV = process.env['NODE_ENV'] || 'development';

// Mock PDP guard: production + mock PDP must fail, never silently fall back.
const MOCK_PDP = process.env['MOCK_PDP'] === 'true';
const SIMULATION_MODE = process.env['SIMULATION_MODE'] === 'true';
const VAULT_DEV_MODE = process.env['VAULT_DEV_MODE'] === 'true';

if (NODE_ENV === 'production' && (MOCK_PDP || SIMULATION_MODE || VAULT_DEV_MODE)) {
  console.error(
    'FATAL: MOCK_GUARD_VIOLATION — production (NODE_ENV=production) must not run with ' +
      'MOCK_PDP / SIMULATION_MODE / VAULT_DEV_MODE enabled. Refusing to start.'
  );
  process.exit(1);
}

export function createApp(): Server {
  return createServer((_req: IncomingMessage, res: ServerResponse) => {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(
      JSON.stringify({
        service: 'business-center-api',
        status: 'ok',
        env: NODE_ENV,
        mockPdp: MOCK_PDP,
        timestamp: new Date().toISOString()
      })
    );
  });
}

export { NODE_ENV, MOCK_PDP, SIMULATION_MODE, VAULT_DEV_MODE, PORT };

// Only start listening when run directly as a script (not when imported in tests)
if (import.meta.url === `file://${process.argv[1]}`) {
  const server = createApp();
  server.listen(PORT, () => {
    console.log(`business-center-api listening on :${PORT} (env=${NODE_ENV})`);
  });
  process.on('uncaughtException', (err) => {
    console.error('UNCAUGHT_EXCEPTION:', err);
    process.exit(1);
  });
  process.on('unhandledRejection', (reason) => {
    console.error('UNHANDLED_REJECTION:', reason);
    process.exit(1);
  });
}
