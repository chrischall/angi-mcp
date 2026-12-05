// Transport seam. The MCP talks to angi.com through this interface so tests can
// inject a stub instead of standing up a real browser bridge. The real
// implementation is mcp-utils' FetchproxyTransport (transport-fetchproxy.ts).
//
// `status()` and `runProbe()` are typed loosely on purpose: their concrete
// shapes belong to @fetchproxy/server (BridgeHealth / BridgeProbeResult). The
// real transport returns the precise types — which are assignable to these —
// and the shared healthcheck registrar consumes it directly.

import type { FetchproxyFetchInit, FetchproxyFetchResult } from '@chrischall/mcp-utils/fetchproxy';

/**
 * One bridge request. `subdomain` picks the host per call: content pages live
 * on `www` (the default), the signed-in account app on `my`.
 */
export type FetchInit = FetchproxyFetchInit;

/** The bridge's `{status, body, url}`; `url` is optional so test stubs can omit it. */
export type FetchResult = Omit<FetchproxyFetchResult, 'url'> & { url?: string };

export interface AngiTransport {
  start(): Promise<void>;
  close(): Promise<void>;
  /** @fetchproxy/server's BridgeHealth. */
  status(): unknown;
  fetch(init: FetchInit): Promise<FetchResult>;
  /** @fetchproxy/server's BridgeProbeResult. */
  runProbe(
    fetchFn: (path: string) => Promise<string>,
    probePath: string
  ): Promise<unknown>;
}
