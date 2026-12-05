import { join } from 'node:path';
import { defineServerBootSuite } from '@chrischall/mcp-utils/test';

// End-to-end boot guard: spawns the REAL built artifact (npm bin, and the
// bundle alone with no node_modules — the .mcpb runtime) and runs the
// handshake an MCP host runs at install time. package.json `bin` IS
// dist/bundle.js: the build is `tsc --noEmit` plus the bundle.
//
// Angi needs no credentials — public tools read www.angi.com and the account
// tools ride the browser tab's own session — so a bare environment must boot.
defineServerBootSuite({
  root: join(import.meta.dirname, '..'),
  bin: 'dist/bundle.js',
  minTools: 5, // a floor: PR CI runs the branch merged with main
  mustInclude: ['angi_healthcheck', 'angi_search_pros'],
  // Keep the boot off the shared fleet concentrator port (37149) so it can
  // never disturb — or be disturbed by — a real bridge on this machine.
  env: { ANGI_WS_PORT: '39731' },
});
