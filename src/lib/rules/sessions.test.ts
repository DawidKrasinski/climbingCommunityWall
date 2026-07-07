import { describe, expect, it } from 'vitest';
import {
  evaluateLogSession,
  isSessionConfirmed,
  mustCreateSession,
  sessionParticipantKey,
  validateActivities,
} from './sessions';

describe('isSessionConfirmed', () => {
  it('requires at least two participants all confirmed', () => {
    expect(isSessionConfirmed([{ user_id: 'a', confirmed: true }])).toBe(false);
    expect(
      isSessionConfirmed([
        { user_id: 'a', confirmed: true },
        { user_id: 'b', confirmed: false },
      ]),
    ).toBe(false);
    expect(
      isSessionConfirmed([
        { user_id: 'a', confirmed: true },
        { user_id: 'b', confirmed: true },
      ]),
    ).toBe(true);
  });
});

describe('mustCreateSession', () => {
  it('creates when tagged, explicit, or multi-confirm', () => {
    expect(mustCreateSession({ explicitCreate: false, taggedUserIds: [], sharedActivityConfirmCount: 0 })).toBe(false);
    expect(mustCreateSession({ explicitCreate: true, taggedUserIds: [], sharedActivityConfirmCount: 0 })).toBe(true);
    expect(mustCreateSession({ explicitCreate: false, taggedUserIds: ['u1'], sharedActivityConfirmCount: 0 })).toBe(true);
    expect(mustCreateSession({ explicitCreate: false, taggedUserIds: [], sharedActivityConfirmCount: 2 })).toBe(true);
  });
});

describe('sessionParticipantKey', () => {
  it('is order-independent', () => {
    expect(sessionParticipantKey(['b', 'a', 'a'])).toBe('a:b');
  });
});

describe('validateActivities', () => {
  it('requires at least one send', () => {
    expect(validateActivities([]).ok).toBe(false);
    expect(validateActivities([{ grade: '7a' }]).ok).toBe(true);
  });
});

describe('evaluateLogSession', () => {
  it('requires activities and partners', () => {
    expect(
      evaluateLogSession({ loggerId: 'a', partnerIds: ['b'], activityCount: 0 }).reason,
    ).toBe('no_activities');
    expect(
      evaluateLogSession({ loggerId: 'a', partnerIds: [], activityCount: 2 }).reason,
    ).toBe('no_partners');
  });
});
