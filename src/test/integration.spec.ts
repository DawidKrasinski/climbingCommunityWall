import { describe, it, expect, beforeEach } from 'vitest';
import { FakeServer } from './fakeServer';

describe('integration: partner request -> chat flow', () => {
  let s: FakeServer;
  beforeEach(() => {
    s = new FakeServer();
    s.addProfile('author');
    s.addProfile('joiner');
  });

  it('creating a request provisions a group chat for the author', () => {
    const req = s.addRequest('author', { title: 'Weekend sport', date: '2099-01-01' });
    expect(req.group_conversation_id).toBeTruthy();
    const group = s.conversations.find((c) => c.id === req.group_conversation_id);
    expect(group?.kind).toBe('partner_group');
    expect(group?.participants).toEqual(['author']);
  });

  it('joining opens a pending application chat (separate from the group)', () => {
    const req = s.addRequest('author', { date: '2099-01-01' });
    const conv = s.joinRequest('joiner', req.id);
    expect(conv).toBeTruthy();
    const application = s.conversations.find((c) => c.id === conv);
    expect(application?.kind).toBe('partner_application');
    expect(s.conversations).toHaveLength(2);
    expect(s.requestParticipants[0]?.status).toBe('pending');
  });

  it('joining the same request twice reuses the application conversation', () => {
    const req = s.addRequest('author', { date: '2099-01-01' });
    const c1 = s.joinRequest('joiner', req.id);
    const c2 = s.joinRequest('joiner', req.id);
    expect(c1).toBe(c2);
    expect(s.conversations.filter((c) => c.kind === 'partner_application')).toHaveLength(1);
  });

  it('author accepting adds the joiner to the request group chat', () => {
    const req = s.addRequest('author', { title: 'Proj session', date: '2099-01-01' });
    const appConv = s.joinRequest('joiner', req.id);
    s.addApplicationMessage('joiner', appConv, 'Hej, mogę w sobotę!');
    const groupId = s.respondPartnerJoin('author', req.id, 'joiner', true);
    expect(groupId).toBe(req.group_conversation_id);
    const group = s.conversations.find((c) => c.id === groupId);
    expect(group?.participants).toContain('joiner');
    expect(s.requestParticipants[0]?.status).toBe('accepted');
  });

  it('accepted joiners reopen the group chat on re-join', () => {
    const req = s.addRequest('author', { date: '2099-01-01' });
    const appConv = s.joinRequest('joiner', req.id);
    s.addApplicationMessage('joiner', appConv, 'Cześć!');
    s.respondPartnerJoin('author', req.id, 'joiner', true);
    const reopened = s.joinRequest('joiner', req.id);
    expect(reopened).toBe(req.group_conversation_id);
  });

  it('author declining keeps the joiner out of the group', () => {
    const req = s.addRequest('author', { date: '2099-01-01' });
    const appConv = s.joinRequest('joiner', req.id);
    s.addApplicationMessage('joiner', appConv, 'Hej!');
    const groupId = s.respondPartnerJoin('author', req.id, 'joiner', false);
    expect(groupId).toBeNull();
    const group = s.conversations.find((c) => c.id === req.group_conversation_id);
    expect(group?.participants).toEqual(['author']);
    expect(s.requestParticipants[0]?.status).toBe('declined');
  });

  it('cannot join own request', () => {
    const req = s.addRequest('author');
    expect(() => s.joinRequest('author', req.id)).toThrowError('own_request');
  });

  it('cannot join a closed request', () => {
    const req = s.addRequest('author', { status: 'closed' });
    expect(() => s.joinRequest('joiner', req.id)).toThrowError('request_closed');
  });

  it('cannot join an expired request', () => {
    const req = s.addRequest('author', { date: '2000-01-01' });
    expect(() => s.joinRequest('joiner', req.id)).toThrowError('request_expired');
  });

  it('blocked users cannot join each other', () => {
    const req = s.addRequest('author', { date: '2099-01-01' });
    s.block('author', 'joiner');
    expect(() => s.joinRequest('joiner', req.id)).toThrowError('blocked');
  });

  it('banned author makes the request unjoinable', () => {
    s.profiles.get('author')!.banned = true;
    const req = s.addRequest('author', { date: '2099-01-01' });
    expect(() => s.joinRequest('joiner', req.id)).toThrowError('author_banned');
  });

  it('only the author can accept or decline a joiner', () => {
    const req = s.addRequest('author', { date: '2099-01-01' });
    s.joinRequest('joiner', req.id);
    expect(() => s.respondPartnerJoin('joiner', req.id, 'joiner', true)).toThrowError('not_author');
  });

  it('author cannot accept before the joiner has messaged', () => {
    const req = s.addRequest('author', { date: '2099-01-01' });
    s.joinRequest('joiner', req.id);
    expect(() => s.respondPartnerJoin('author', req.id, 'joiner', true)).toThrowError(
      'joiner_has_not_messaged',
    );
  });
});

describe('integration: activity -> reputation flow', () => {
  let s: FakeServer;
  beforeEach(() => {
    s = new FakeServer();
    s.addProfile('a');
    s.addProfile('b');
  });

  it('mutual climb confirmation unlocks reviews', () => {
    const climbId = s.logClimb('a', ['b']);
    expect(s.isClimbConfirmed(climbId)).toBe(false);
    s.confirmClimb('b', climbId);
    expect(s.isClimbConfirmed(climbId)).toBe(true);
    expect(() => s.addReview('a', 'b', 5)).not.toThrow();
  });

  it('reviews without a shared confirmed climb are rejected', () => {
    expect(() => s.addReview('a', 'b', 5)).toThrowError('no_confirmed_climb');
  });

  it('trust score reflects review count and average', () => {
    const climbId = s.logClimb('a', ['b']);
    s.confirmClimb('b', climbId);
    s.addReview('a', 'b', 5);
    s.addReview('b', 'a', 4);
    expect(s.trustScore('b')).toBeGreaterThan(0);
  });
});

describe('integration: climb logging', () => {
  let s: FakeServer;
  beforeEach(() => {
    s = new FakeServer();
    s.addProfile('solo');
    s.addProfile('p1');
  });

  it('logging with no partners is rejected', () => {
    // logging with no partners is rejected
    expect(() => s.logClimb('solo', [])).toThrowError('no_partners');
  });
});
