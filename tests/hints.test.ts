import { describe, it, expect } from 'vitest';
import { expectMintHintContract, mintHintReport } from '@chrischall/mcp-utils/test';
import { servedTools } from './_tools.js';

/**
 * Context-group hints (`_meta.mint`), read off `tools/list`.
 *
 * angi-mcp answers no what's-new / what's-due / what's-on question: the public
 * tools are directory lookups, and the signed-in project and review records
 * pass through raw (no populated record has ever been observed, so there is no
 * date or status field to brief on). So every tool is a `lookup` and nothing
 * is canonical — the table pins that, so adding a canonical read later has to
 * come with its brief view.
 */
const EXPECTED_BY_INTENT = {
  lookup: [
    'angi_search_pros',
    'angi_get_pro',
    'angi_get_reviews',
    'angi_list_trades',
    'angi_list_cities',
    'angi_get_account',
    'angi_list_my_projects',
    'angi_list_my_reviews',
  ],
};

describe('_meta.mint hints on the served tool list', () => {
  it('meets the host contract, all in the home domain', async () => {
    expectMintHintContract(await servedTools(), { prefix: 'angi', domain: 'home' });
  });

  it('declares the intent table, with no canonical read and no subject', async () => {
    const tools = await servedTools();
    const report = mintHintReport(tools, { prefix: 'angi' });
    expect(
      Object.fromEntries(Object.entries(report.byIntent).map(([k, v]) => [k, [...v].sort()])),
    ).toEqual({ lookup: [...EXPECTED_BY_INTENT.lookup].sort() });
    expect(report.canonical).toEqual([]);
    const withSubject = tools.filter((t) => t._meta?.mint && 'subject' in (t._meta.mint as object));
    expect(withSubject.map((t) => t.name)).toEqual([]);
  });

  it('gives the pro search the words a person says', async () => {
    const search = (await servedTools()).find((t) => t.name === 'angi_search_pros')!;
    expect((search._meta!.mint as { aliases: string[] }).aliases).toEqual(
      expect.arrayContaining(['contractor', 'plumber', 'electrician', 'handyman']),
    );
  });
});
