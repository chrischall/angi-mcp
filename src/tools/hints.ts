import { mintMeta } from '@chrischall/mcp-utils/mint';

/**
 * Context-group hints, published on each tool as `_meta.mint` (the mcp-host
 * context-groups contract, held in `@chrischall/mcp-utils/mint`).
 *
 * angi-mcp sits in the `home` group and answers lookups only: nothing here is
 * a what's-new / what's-due / what's-on read (the signed-in project and review
 * records pass through raw and carry no observed date or status), so no tool
 * is canonical and none names a subject.
 */
export const homeMeta = mintMeta('home');
