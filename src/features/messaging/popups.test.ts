import { describe, it, expect } from 'vitest';
import { openPopup, closePopup, MAX_POPUPS } from './popups';

describe('chat popup manager', () => {
  it('opens a popup at the front of the list', () => {
    expect(openPopup([], 'a')).toEqual(['a']);
    expect(openPopup(['a'], 'b')).toEqual(['b', 'a']);
  });

  it('dedupes and moves an existing popup to the front (most recent)', () => {
    expect(openPopup(['a', 'b'], 'b')).toEqual(['b', 'a']);
    expect(openPopup(['a', 'b', 'c'], 'a')).toEqual(['a', 'b', 'c']);
  });

  it('caps the number of open popups, evicting the oldest', () => {
    let list: string[] = [];
    for (const id of ['a', 'b', 'c', 'd']) list = openPopup(list, id);
    expect(list).toHaveLength(MAX_POPUPS);
    expect(list).toEqual(['d', 'c', 'b']); // 'a' evicted
  });

  it('closes a popup', () => {
    expect(closePopup(['a', 'b'], 'a')).toEqual(['b']);
    expect(closePopup(['a'], 'missing')).toEqual(['a']);
  });

  it('respects a custom max', () => {
    expect(openPopup(['a', 'b'], 'c', 2)).toEqual(['c', 'a']);
  });
});
