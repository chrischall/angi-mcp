import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { checkReleaseFiles, versionSyncTest } from '@chrischall/mcp-utils/test';

const ROOT = join(import.meta.dirname, '..');

describe('version sync', () => {
  it('every x-release-please-version marker in src matches package.json', () => {
    expect(versionSyncTest({ srcDir: join(ROOT, 'src'), pkgPath: join(ROOT, 'package.json') })).toEqual([]);
  });

  // Every version-bearing manifest matches package.json AND is registered in
  // release-please's extra-files — this is what fails the release PR's CI when
  // a registration is missing.
  it('release-please keeps every version-bearing file in step', () => {
    expect(checkReleaseFiles({ root: ROOT, versionFiles: ['src/version.ts'] })).toEqual([]);
  });

  it('lets a breaking change cut a major (no bump-minor-pre-major)', () => {
    // Removed deliberately after it kept this server on 0.x through the SDK v2
    // migration; don't reinstate it.
    const cfg = JSON.parse(readFileSync(join(ROOT, 'release-please-config.json'), 'utf8')).packages['.'];
    expect(cfg['bump-minor-pre-major']).toBeUndefined();
  });
});
