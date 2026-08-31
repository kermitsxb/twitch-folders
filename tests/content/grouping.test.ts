import { describe, expect, it } from 'vitest';
import { groupChannels } from '../../src/content/grouping';
import type { ChannelInfo } from '../../src/content/types';
import type { Folder } from '../../src/storage/types';

function channel(overrides: Partial<ChannelInfo>): ChannelInfo {
  return {
    login: 'login',
    displayName: 'Login',
    avatarUrl: '',
    isLive: false,
    href: '/login',
    ...overrides,
  };
}

describe('groupChannels', () => {
  const folders: Folder[] = [
    { id: 'f2', name: 'Musique', order: 1 },
    { id: 'f1', name: 'Speedrun', order: 0 },
  ];

  it('orders folder groups by folder.order and appends "Sans dossier" last', () => {
    const groups = groupChannels([], folders, {});
    expect(groups.map((g) => g.folder?.name ?? 'Sans dossier')).toEqual([
      'Speedrun',
      'Musique',
      'Sans dossier',
    ]);
  });

  it('puts unassigned and unknown-folder channels in the "Sans dossier" group', () => {
    const channels = [
      channel({ login: 'a', displayName: 'A' }),
      channel({ login: 'b', displayName: 'B' }),
    ];
    const assignments = { a: 'does-not-exist' };

    const groups = groupChannels(channels, folders, assignments);
    const unassignedGroup = groups[groups.length - 1];
    expect(unassignedGroup.folder).toBeNull();
    expect(unassignedGroup.channels.map((c) => c.login)).toEqual(['a', 'b']);
  });

  it('sorts channels live-first then alphabetically within a group', () => {
    const channels = [
      channel({ login: 'zebra', displayName: 'Zebra', isLive: true }),
      channel({ login: 'alpha', displayName: 'Alpha', isLive: false }),
      channel({ login: 'beta', displayName: 'Beta', isLive: true }),
    ];
    const assignments = { zebra: 'f1', alpha: 'f1', beta: 'f1' };

    const groups = groupChannels(channels, folders, assignments);
    const speedrun = groups.find((g) => g.folder?.id === 'f1');
    expect(speedrun?.channels.map((c) => c.login)).toEqual(['beta', 'zebra', 'alpha']);
    expect(speedrun?.liveCount).toBe(2);
  });

  it('sorts live channels by descending viewer count by default', () => {
    const channels = [
      channel({ login: 'zebra', displayName: 'Zebra', isLive: true, viewers: 500 }),
      channel({ login: 'alpha', displayName: 'Alpha', isLive: true, viewers: 50 }),
      channel({ login: 'mango', displayName: 'Mango', isLive: true, viewers: 200 }),
    ];
    const assignments = { zebra: 'f1', alpha: 'f1', mango: 'f1' };

    const groups = groupChannels(channels, folders, assignments);
    const speedrun = groups.find((g) => g.folder?.id === 'f1');
    expect(speedrun?.channels.map((c) => c.login)).toEqual(['zebra', 'mango', 'alpha']);
  });

  it('sorts alphabetically instead when sortOrder is "name", ignoring viewer count', () => {
    const channels = [
      channel({ login: 'zebra', displayName: 'Zebra', isLive: true, viewers: 500 }),
      channel({ login: 'alpha', displayName: 'Alpha', isLive: true, viewers: 50 }),
    ];
    const assignments = { zebra: 'f1', alpha: 'f1' };

    const groups = groupChannels(channels, folders, assignments, 'name');
    const speedrun = groups.find((g) => g.folder?.id === 'f1');
    expect(speedrun?.channels.map((c) => c.login)).toEqual(['alpha', 'zebra']);
  });

  it('keeps live channels before offline ones regardless of sortOrder', () => {
    const channels = [
      channel({ login: 'offlineHighViewers', displayName: 'Z', isLive: false, viewers: 9999 }),
      channel({ login: 'liveLowViewers', displayName: 'A', isLive: true, viewers: 1 }),
    ];
    const assignments = { offlineHighViewers: 'f1', liveLowViewers: 'f1' };

    const groups = groupChannels(channels, folders, assignments, 'viewers');
    const speedrun = groups.find((g) => g.folder?.id === 'f1');
    expect(speedrun?.channels.map((c) => c.login)).toEqual(['liveLowViewers', 'offlineHighViewers']);
  });
});
