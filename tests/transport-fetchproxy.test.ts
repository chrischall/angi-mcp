import { afterEach, describe, expect, it, vi } from 'vitest';
import type { FetchproxyServer } from '@fetchproxy/server';
import { createAngiTransport } from '../src/transport-fetchproxy.js';

/** Capture the options the transport hands to `new FetchproxyServer(...)`. */
function captureServer() {
  const seen: Record<string, unknown>[] = [];
  const request = vi.fn(async () => ({ status: 200, body: 'ok', url: 'https://www.angi.com/robots.txt' }));
  const createServer = (opts: unknown) => {
    seen.push(opts as Record<string, unknown>);
    return { request, bridgeHealth: () => ({ port: 1 }) } as unknown as FetchproxyServer;
  };
  return { seen, request, createServer };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('createAngiTransport', () => {
  it('leaves the port unset when none is given, so FETCHPROXY_WS_PORT ?? 37149 applies', () => {
    const { seen, createServer } = captureServer();
    createAngiTransport({ version: '9.9.9', createServer });
    expect(seen[0]).not.toHaveProperty('port');
  });

  it('forwards an explicit ANGI_WS_PORT override', () => {
    const { seen, createServer } = captureServer();
    createAngiTransport({ version: '9.9.9', port: 39_731, createServer });
    expect(seen[0]).toMatchObject({ port: 39_731 });
  });

  it('announces angi-mcp on angi.com, defaulting to the www subdomain', async () => {
    const { seen, request, createServer } = captureServer();
    const t = createAngiTransport({ version: '9.9.9', createServer });
    expect(seen[0]).toMatchObject({ serverName: 'angi-mcp', version: '9.9.9', domains: ['angi.com'] });
    await t.fetch({ method: 'GET', path: '/robots.txt' });
    expect(request).toHaveBeenCalledWith('GET', '/robots.txt', { subdomain: 'www' });
    await t.fetch({ method: 'GET', path: '/myprojects', subdomain: 'my' });
    expect(request).toHaveBeenLastCalledWith('GET', '/myprojects', { subdomain: 'my' });
  });

  it('logs each fetch to stderr only when ANGI_DEBUG=1', async () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    const quiet = captureServer();
    await createAngiTransport({ version: '1', env: {}, createServer: quiet.createServer }).fetch({
      method: 'GET',
      path: '/a',
    });
    expect(err).not.toHaveBeenCalled();

    const loud = captureServer();
    const res = await createAngiTransport({
      version: '1',
      env: { ANGI_DEBUG: '1' },
      createServer: loud.createServer,
    }).fetch({ method: 'GET', path: '/b' });
    expect(res).toEqual({ status: 200, body: 'ok', url: 'https://www.angi.com/robots.txt' });
    const lines = err.mock.calls.map((c) => c.slice(0, 2).join(' '));
    expect(lines).toEqual(['[angi-mcp:bridge] fetch:start', '[angi-mcp:bridge] fetch:done']);
  });
});
