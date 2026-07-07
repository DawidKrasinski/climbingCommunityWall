import { describe, expect, it } from 'vitest';
import { canRespondToTag, createTagInviteState, evaluateTag, tagAffectsTrust } from './tags';

describe('evaluateTag', () => {
  it('blocks self and duplicate tags', () => {
    expect(evaluateTag('a', 'a', []).allowed).toBe(false);
    expect(evaluateTag('a', 'b', ['b']).allowed).toBe(false);
    expect(evaluateTag('a', 'b', []).allowed).toBe(true);
  });
});

describe('createTagInviteState', () => {
  it('starts pending', () => {
    const t = createTagInviteState('post', 'p1', 'u2', 'u1');
    expect(t.status).toBe('pending');
  });
});

describe('canRespondToTag', () => {
  it('only tagged user can respond while pending', () => {
    const invite = createTagInviteState('session', 's1', 'u2', 'u1');
    expect(canRespondToTag(invite, 'u2')).toBe(true);
    expect(canRespondToTag(invite, 'u1')).toBe(false);
  });
});

describe('tagAffectsTrust', () => {
  it('posts never affect trust', () => {
    expect(tagAffectsTrust('post')).toBe(false);
    expect(tagAffectsTrust('session')).toBe(true);
  });
});
