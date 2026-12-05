#!/usr/bin/env node
// angi-mcp entrypoint.
//
// Boot sequence:
//   1. Construct the fetchproxy transport. Its port is left unset unless
//      ANGI_WS_PORT overrides it, so @fetchproxy/server applies
//      FETCHPROXY_WS_PORT ?? 37149 — the port the whole fetchproxy fleet
//      shares, which the ContextMint Bridge extension dials.
//   2. AngiClient.start() brings the bridge up BEFORE runMcp connects stdio, so
//      a bridge that cannot come up surfaces here rather than wedging the
//      JSON-RPC channel on the host's first tool call.
//   3. runMcp registers the tools, prints the stderr banner, wires
//      SIGINT/SIGTERM to close the transport, and connects stdio.
//
// Angi needs no credentials of its own. Most tools read public www.angi.com
// pages, but angi_get_account, angi_list_my_projects and angi_list_my_reviews
// read my.angi.com with the tab's signed-in session and return the user's
// personal data (name, email, projects, reviews). The bridge is required for
// reachability too — Cloudflare 403s any server-side request to www.angi.com,
// so every request runs inside the user's tab.

import { runMcp, readPortEnv } from '@chrischall/mcp-utils';
import { FETCHPROXY_DEFAULT_PORT } from '@chrischall/mcp-utils/fetchproxy';
import { VERSION } from './version.js';
import { AngiClient } from './client.js';
import { createAngiTransport } from './transport-fetchproxy.js';
import { registerSearchTools } from './tools/search.js';
import { registerProTools } from './tools/pros.js';
import { registerTaxonomyTools } from './tools/taxonomy.js';
import { registerAccountTools } from './tools/account.js';
import { registerHealthcheckTools } from './tools/healthcheck.js';

const port = readPortEnv('ANGI_WS_PORT');

const transport = createAngiTransport({ port, version: VERSION });
const client = new AngiClient({ transport });
await client.start();

await runMcp({
  name: 'angi-mcp',
  version: VERSION,
  deps: client,
  tools: [
    registerSearchTools,
    registerProTools,
    registerTaxonomyTools,
    registerAccountTools,
    (server) => registerHealthcheckTools(server, client, transport),
  ],
  banner:
    `[angi-mcp] v${VERSION} — reads angi.com through the user's signed-in browser tab via the ` +
    `fetchproxy bridge on 127.0.0.1:${port ?? readPortEnv('FETCHPROXY_WS_PORT', FETCHPROXY_DEFAULT_PORT)}. Install the ContextMint Bridge extension ` +
    '(see https://github.com/nullnet-app/contextmint-bridge/releases) and keep an angi.com tab open. ' +
    'This project was developed and is maintained by AI (Claude). Use at your own discretion.',
  shutdown: { onSignal: () => client.close() },
});
