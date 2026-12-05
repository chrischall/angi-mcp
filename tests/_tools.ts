import { listRegisteredTools } from '@chrischall/mcp-utils/test';
import { AngiClient } from '../src/client.js';
import type { AngiTransport } from '../src/transport.js';
import { registerSearchTools } from '../src/tools/search.js';
import { registerProTools } from '../src/tools/pros.js';
import { registerTaxonomyTools } from '../src/tools/taxonomy.js';
import { registerAccountTools } from '../src/tools/account.js';
import { registerHealthcheckTools } from '../src/tools/healthcheck.js';

export const stubTransport: AngiTransport = {
  start: async () => {},
  close: async () => {},
  status: () => ({}),
  fetch: async () => ({ status: 200, body: '' }),
  runProbe: async () => ({}),
};

/** The full served `tools/list` (annotations, schemas, `_meta`), from the real registrars. */
export function servedTools() {
  const client = new AngiClient({ transport: stubTransport });
  return listRegisteredTools([
    (s) => registerSearchTools(s, client),
    (s) => registerProTools(s, client),
    (s) => registerTaxonomyTools(s, client),
    (s) => registerAccountTools(s, client),
    (s) => registerHealthcheckTools(s, client, stubTransport as never),
  ]);
}
