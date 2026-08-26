// tests/content/sidebar-scanner.test.ts
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { scanSidebar } from '../../src/content/sidebar-scanner';

const fixtureHtml = readFileSync(
  path.resolve(__dirname, '../fixtures/sidebar.html'),
  'utf-8'
);

describe('scanSidebar', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('returns null when the followed channels container is not found', () => {
    document.body.innerHTML = '<div>nothing here</div>';
    expect(scanSidebar(document)).toBeNull();
  });

  it('extracts channel data from the native sidebar markup', () => {
    document.body.innerHTML = fixtureHtml;
    const channels = scanSidebar(document);

    expect(channels).not.toBeNull();
    expect(channels).toHaveLength(3);

    expect(channels?.[0]).toEqual({
      login: 'shroud',
      displayName: 'shroud',
      avatarUrl: 'https://example.com/shroud.jpg',
      isLive: true,
      game: 'Just Chatting',
      viewers: 12300,
      href: '/shroud',
    });

    const offline = channels?.find((c) => c.login === 'offlineuser');
    expect(offline?.isLive).toBe(false);
    expect(offline?.game).toBeUndefined();
    expect(offline?.viewers).toBeUndefined();
  });
});
