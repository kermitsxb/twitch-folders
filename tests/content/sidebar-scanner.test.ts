// tests/content/sidebar-scanner.test.ts
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  findFollowedSectionContainer,
  findItemsWrapper,
  findShowLessButton,
  findShowMoreButton,
  findShowMoreWrapper,
  findSideNavRoot,
  scanSidebar,
} from '../../src/content/sidebar-scanner';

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

    const falkalive = channels?.find((c) => c.login === 'falkalive');
    expect(falkalive).toEqual({
      login: 'falkalive',
      displayName: 'FalkaLive',
      avatarUrl:
        'https://static-cdn.jtvnw.net/jtv_user_pictures/756bc032-a6df-4bb0-864c-d04bf978eccd-profile_image-70x70.png',
      isLive: true,
      game: 'Discussions',
      viewers: 219,
      href: '/falkalive',
    });

    const frenchViewer = channels?.find((c) => c.login === 'frenchviewer');
    expect(frenchViewer?.isLive).toBe(true);
    expect(frenchViewer?.viewers).toBe(2300);

    const offline = channels?.find((c) => c.login === 'offlineuser');
    expect(offline?.isLive).toBe(false);
    expect(offline?.game).toBe('Discussions');
    expect(offline?.viewers).toBeUndefined();
  });

  it('scopes the scan to the first followed section only, ignoring a duplicate section', () => {
    document.body.innerHTML = `
      <div class="side-nav-section" aria-label="Chaînes suivies">
        <a href="/first" data-test-selector="followed-channel">
          <p data-a-target="side-nav-title">First</p>
        </a>
      </div>
      <div class="side-nav-section" aria-label="Autre section">
        <a href="/second" data-test-selector="followed-channel">
          <p data-a-target="side-nav-title">Second</p>
        </a>
      </div>
    `;

    const channels = scanSidebar(document);
    expect(channels).not.toBeNull();
    expect(channels).toHaveLength(1);
    expect(channels?.[0].login).toBe('first');
  });

  it('parses a viewer count using a narrow no-break space (U+202F) before the k/m suffix', () => {
    document.body.innerHTML = `
      <div class="side-nav-section" aria-label="Chaînes suivies">
        <a href="/narrowspace" data-test-selector="followed-channel">
          <p data-a-target="side-nav-title">NarrowSpace</p>
          <div data-a-target="side-nav-live-status">
            <span aria-hidden="true">1,2 k</span>
          </div>
        </a>
      </div>
    `;

    const channels = scanSidebar(document);
    expect(channels?.[0].viewers).toBe(1200);
  });
});

describe('findFollowedSectionContainer', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('returns the .side-nav-section element when channels are present', () => {
    document.body.innerHTML = fixtureHtml;
    const container = findFollowedSectionContainer(document);
    expect(container).not.toBeNull();
    expect(container?.classList.contains('side-nav-section')).toBe(true);
  });

  it('returns null when no followed channel items are present', () => {
    document.body.innerHTML = '<div>nothing</div>';
    expect(findFollowedSectionContainer(document)).toBeNull();
  });
});

describe('findItemsWrapper', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('returns the .tw-transition-group wrapper when present', () => {
    document.body.innerHTML = fixtureHtml;
    const wrapper = findItemsWrapper(document);
    expect(wrapper).not.toBeNull();
    expect(wrapper?.classList.contains('tw-transition-group')).toBe(true);
  });

  it('returns null when no followed channel items are present', () => {
    document.body.innerHTML = '<div>nothing</div>';
    expect(findItemsWrapper(document)).toBeNull();
  });
});

describe('findSideNavRoot', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('returns the nav#side-nav element when present', () => {
    document.body.innerHTML = fixtureHtml;
    const nav = findSideNavRoot(document);
    expect(nav).not.toBeNull();
    expect(nav?.id).toBe('side-nav');
  });

  it('returns null when there is no nav#side-nav element', () => {
    document.body.innerHTML = '<div>nothing</div>';
    expect(findSideNavRoot(document)).toBeNull();
  });
});

describe('findShowMoreWrapper / findShowMoreButton / findShowLessButton', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('finds the show-more wrapper and button in the fixture (collapsed state)', () => {
    document.body.innerHTML = fixtureHtml;
    const wrapper = findShowMoreWrapper(document);
    expect(wrapper).not.toBeNull();
    expect(wrapper?.classList.contains('side-nav-show-more-toggle__button')).toBe(true);

    const showMore = findShowMoreButton(document);
    expect(showMore).not.toBeNull();
    expect(showMore?.textContent).toContain('Afficher plus');

    expect(findShowLessButton(document)).toBeNull();
  });

  it('finds the show-less button once expanded', () => {
    document.body.innerHTML = fixtureHtml;
    const wrapper = document.querySelector('.side-nav-show-more-toggle__button') as HTMLElement;
    const showLessButton = document.createElement('button');
    showLessButton.setAttribute('data-test-selector', 'ShowLess');
    showLessButton.textContent = 'Afficher moins';
    wrapper.appendChild(showLessButton);

    expect(findShowLessButton(document)).toBe(showLessButton);
  });

  it('returns null for all three when there are no followed channels', () => {
    document.body.innerHTML = '<div>nothing</div>';
    expect(findShowMoreWrapper(document)).toBeNull();
    expect(findShowMoreButton(document)).toBeNull();
    expect(findShowLessButton(document)).toBeNull();
  });
});
