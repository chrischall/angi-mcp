import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { checkManifestRoster, checkPackaging } from '@chrischall/mcp-utils/test';
import { servedTools } from './_tools.js';

const ROOT = join(import.meta.dirname, '..');
const readJson = (p: string) => JSON.parse(readFileSync(join(ROOT, p), 'utf8'));

describe('packaging', () => {
  // package.json / plugin.json / .mcp.json / server.json, and manifest.json's
  // mcpb schema (one stray top-level key fails `mcpb pack`, close to invisibly:
  // v0.1.0 shipped with no .mcpb for exactly that reason).
  it('passes the fleet packaging checks', () => {
    expect(checkPackaging({ root: ROOT })).toEqual([]);
  });

  it('manifest.json and the README name exactly the served tools', async () => {
    expect(
      checkManifestRoster({ root: ROOT, registered: await servedTools(), readme: true, prefix: 'angi' }),
    ).toEqual([]);
  });
});

describe('install surfaces declare the env the server reads', () => {
  // The server reads ANGI_WS_PORT (src/index.ts) and ANGI_DEBUG
  // (src/transport-fetchproxy.ts). An install path that does not declare a key
  // leaves its users no way to set it.
  const manifest = readJson('manifest.json') as Record<string, unknown>;
  const serverJson = readJson('server.json') as {
    packages: { environmentVariables?: { name: string; isRequired?: boolean }[] }[];
  };
  const SERVER_KEYS = ['ANGI_DEBUG', 'ANGI_WS_PORT'];
  const env = (manifest.server as { mcp_config: { env?: Record<string, string> } }).mcp_config.env ?? {};

  it('wires each server key through manifest.json mcp_config.env', () => {
    expect(Object.keys(env).sort()).toEqual(expect.arrayContaining(SERVER_KEYS));
  });

  it('backs every ${user_config.*} reference with a declared, optional user_config entry', () => {
    const userConfig = (manifest.user_config ?? {}) as Record<string, { required?: boolean }>;
    const refs = Object.values(env).flatMap((v) => [...v.matchAll(/\$\{user_config\.([^}]+)\}/g)].map((m) => m[1]!));
    expect(refs.sort()).toEqual(Object.keys(userConfig).sort());
    for (const k of refs) expect(userConfig[k]?.required, k).toBe(false);
  });

  it('declares each server key as optional in server.json', () => {
    const vars = serverJson.packages.flatMap((p) => p.environmentVariables ?? []);
    for (const k of SERVER_KEYS) {
      expect(vars.find((v) => v.name === k), k).toMatchObject({ isRequired: false });
    }
  });
});
