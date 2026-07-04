import { describe, expect, it } from 'vitest';
import { truncateMessagePreview } from './messagePreview';

describe('truncateMessagePreview', () => {
  it('returns short text unchanged', () => {
    expect(truncateMessagePreview('Cześć!', 40)).toBe('Cześć!');
  });

  it('truncates long text with ellipsis', () => {
    const long = 'To jest bardzo długa wiadomość która powinna zostać ucięta na liście rozmów';
    const out = truncateMessagePreview(long, 30);
    expect(out.endsWith('...')).toBe(true);
    expect(out.length).toBeLessThanOrEqual(33);
    expect(out.startsWith('To jest bardzo długa wiadomość')).toBe(true);
  });

  it('collapses whitespace', () => {
    expect(truncateMessagePreview('  hej   tam  ', 40)).toBe('hej tam');
  });
});
