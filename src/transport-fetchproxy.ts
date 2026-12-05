// The real AngiTransport: the shared fetchproxy transport from
// @chrischall/mcp-utils/fetchproxy, configured for angi.com.
//
// Angi fronts www.angi.com with Cloudflare: every content page returns 403 to a
// plain server-side fetch, and the cf_clearance cookie is bound to IP + User-
// Agent + TLS fingerprint together, so lifting it out of the browser does not
// help. Requests therefore run inside the user's own signed-in tab, which has
// already cleared the challenge. Only the sitemaps are reachable server-side —
// the client fetches those with plain node fetch and never touches the bridge
// for them.

import {
  createFetchproxyTransport,
  type CreateFetchproxyTransportOptions,
  type FetchproxyTransport,
} from '@chrischall/mcp-utils/fetchproxy';

export type { FetchproxyTransport };

export interface AngiTransportOptions {
  /**
   * The bridge port. Leave it unset (the default) so `@fetchproxy/server`
   * applies `FETCHPROXY_WS_PORT ?? 37149` — the port the whole fleet shares and
   * the ContextMint Bridge extension dials. Only `ANGI_WS_PORT` sets it.
   */
  port?: number | undefined;
  version: string;
  fetchTimeoutMs?: number;
  /** Env source for `ANGI_DEBUG` (default `process.env`). */
  env?: NodeJS.ProcessEnv;
  /** Test seam: build a mock `FetchproxyServer` instead of the real one. */
  createServer?: CreateFetchproxyTransportOptions['createServer'];
}

/** Build the bridge transport. `ANGI_DEBUG=1` logs each fetch to stderr. */
export function createAngiTransport(opts: AngiTransportOptions): FetchproxyTransport {
  const transport = createFetchproxyTransport<FetchproxyTransport>({
    serverName: 'angi-mcp',
    version: opts.version,
    logListening: true,
    // Subdomains of angi.com match automatically.
    domains: ['angi.com'],
    defaultSubdomain: 'www',
    ...(opts.port !== undefined ? { port: opts.port } : {}),
    ...(opts.fetchTimeoutMs !== undefined ? { fetchTimeoutMs: opts.fetchTimeoutMs } : {}),
    ...(opts.createServer !== undefined ? { createServer: opts.createServer } : {}),
  });

  // Spelled `process.env.ANGI_DEBUG` (not `(opts.env ?? process.env).X`) so
  // the fleet surface lint sees the read and keeps the declaration live.
  const debug = opts.env ? opts.env.ANGI_DEBUG : process.env.ANGI_DEBUG;
  if (debug === '1') {
    const inner = transport.fetch;
    transport.fetch = async (init) => {
      const start = Date.now();
      console.error('[angi-mcp:bridge]', 'fetch:start', { method: init.method, path: init.path });
      const res = await inner(init);
      console.error('[angi-mcp:bridge]', 'fetch:done', {
        path: init.path,
        elapsed: Date.now() - start,
        status: res.status,
        bodyLen: res.body.length,
      });
      return res;
    };
  }
  return transport;
}
