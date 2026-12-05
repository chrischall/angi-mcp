import { describe, it, expect } from 'vitest';
import { annotationProblems } from '@chrischall/mcp-utils/test';
import { servedTools } from './_tools.js';

describe('every tool is annotated truthfully', () => {
  it('registers the full surface (guards against a registrar being dropped here)', async () => {
    expect(await servedTools()).toHaveLength(9);
  });

  it('meets the fleet annotation rules', async () => {
    expect(annotationProblems(await servedTools())).toEqual([]);
  });

  it('marks every tool open-world — each one reaches angi.com', async () => {
    const closed = (await servedTools()).filter((t) => t.annotations?.openWorldHint !== true);
    expect(closed.map((t) => t.name)).toEqual([]);
  });

  it('is read-only end to end (angi-mcp has no write tools)', async () => {
    const writes = (await servedTools()).filter((t) => t.annotations?.readOnlyHint !== true);
    expect(writes.map((t) => t.name)).toEqual([]);
  });
});
