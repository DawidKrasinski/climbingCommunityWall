import { describe, expect, it } from 'vitest';
import { friendIdSet } from './friends';
import { sortPartnersByContactHistory } from './partners';

type Partner = { id: string; author: { id: string } };

const partners: Partner[] = [
  { id: '1', author: { id: 'unknown' } },
  { id: '2', author: { id: 'chatted' } },
  { id: '3', author: { id: 'other' } },
  { id: '4', author: { id: 'chatted2' } },
];

describe('sortPartnersByContactHistory', () => {
  it('puts partners with prior chats first', () => {
    const contacts = friendIdSet(['chatted', 'chatted2']);
    expect(sortPartnersByContactHistory(partners, contacts).map((p) => p.id)).toEqual([
      '2',
      '4',
      '1',
      '3',
    ]);
  });

  it('preserves relative order within each group', () => {
    const contacts = friendIdSet(['chatted']);
    expect(sortPartnersByContactHistory(partners, contacts).map((p) => p.id)).toEqual([
      '2',
      '1',
      '3',
      '4',
    ]);
  });

  it('does not throw when author is missing', () => {
    const rows = [
      { id: '1', author: null },
      { id: '2', author: { id: 'chatted' } },
    ] as Partner[];
    const contacts = friendIdSet(['chatted']);
    expect(() => sortPartnersByContactHistory(rows, contacts)).not.toThrow();
    expect(sortPartnersByContactHistory(rows, contacts).map((p) => p.id)).toEqual(['2', '1']);
  });
});
