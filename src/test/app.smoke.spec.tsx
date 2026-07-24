// ============================================================================
// Global app-level integration ("e2e-style") smoke test.
//
// Mounts the real route tree with a mocked Supabase backend and an authenticated
// session, then visits every primary route and asserts it renders its screen
// (and never falls through to the landing/404 redirect). This is the kind of
// test that reproduces the "profile section does not load" regression.
//
// NOTE: This is an in-memory integration test (jsdom + mocked Supabase) — fully
// reproducible without external services. A true browser E2E (Playwright)
// additionally needs a running app + live/seeded Supabase.
// ============================================================================

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

// ── Mock the Supabase client ────────────────────────────────────────────────
vi.mock('@/lib/supabase/client', () => {
  const PROFILE = {
    id: 'me',
    name: 'Test Climber',
    avatar_color: '#f07030',
    avatar_url: null,
    location: 'Kraków, PL',
    bio: 'Test bio',
    grades: { sport: '7a', boulder: 'V6' },
    experience_level: 'advanced',
    verified: true,
    trust_score: 45,
    preferred_language: 'en',
    onboarded: true,
    role: 'user',
    banned: false,
    flagged: false,
    created_at: '2020-01-01T00:00:00Z',
    updated_at: '2020-01-01T00:00:00Z',
  };

  const singleFor = (table: string): unknown => {
    switch (table) {
      case 'profiles':
        return PROFILE;
      case 'conversations':
        return { id: 'conv1', partner_request_id: null, created_by: 'me', kind: 'direct', created_at: '2020-01-01' };
      case 'partner_requests':
        return {
          id: 'req1',
          author_id: 'other',
          title: 'Test request',
          status: 'open',
          date: null,
          author: PROFILE,
        };
      default:
        return { id: 'x' };
    }
  };

  class Builder {
    constructor(private table: string) {}
    select() {
      return this;
    }
    insert() {
      return this;
    }
    update() {
      return this;
    }
    delete() {
      return this;
    }
    upsert() {
      return this;
    }
    eq() {
      return this;
    }
    neq() {
      return this;
    }
    in() {
      return this;
    }
    gt() {
      return this;
    }
    order() {
      return this;
    }
    limit() {
      return this;
    }
    single() {
      return Promise.resolve({ data: singleFor(this.table), error: null });
    }
    maybeSingle() {
      return Promise.resolve({ data: singleFor(this.table), error: null });
    }
    // Awaiting a list query.
    then(onF: (v: { data: unknown[]; error: null; count: number }) => unknown, onR?: unknown) {
      return Promise.resolve({ data: [], error: null, count: 0 }).then(onF, onR as never);
    }
  }

  const channel = () => {
    const ch = { on: () => ch, subscribe: () => ch };
    return ch;
  };

  return {
    isSupabaseConfigured: true,
    supabase: {
      from: (table: string) => new Builder(table),
      rpc: () => Promise.resolve({ data: 'conv1', error: null }),
      channel,
      removeChannel: () => {},
      auth: {
        getSession: () =>
          Promise.resolve({ data: { session: { user: { id: 'me' } } }, error: null }),
        onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
        signOut: () => Promise.resolve({ error: null }),
      },
      storage: { from: () => ({ upload: vi.fn(), getPublicUrl: () => ({ data: { publicUrl: '' } }) }) },
    },
  };
});

import { AuthProvider } from '@/features/auth/AuthProvider';
import { ChatPopupProvider } from '@/features/messaging/ChatPopupContext';
import { AppRoutes } from '@/app/AppRoutes';
import '@/lib/i18n/config';

function renderAt(path: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <AuthProvider>
        <MemoryRouter initialEntries={[path]}>
          <ChatPopupProvider>
            <AppRoutes />
          </ChatPopupProvider>
        </MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>,
  );
}

describe('app smoke: authenticated routes render', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('renders the Feed', async () => {
    renderAt('/feed');
    expect(await screen.findByRole('button', { name: 'Partners' })).toBeInTheDocument();
  });

  it('renders the Map / Atlas', async () => {
    renderAt('/map');
    expect(await screen.findByText('Climbing Atlas')).toBeInTheDocument();
  });

  it('renders the Notifications screen', async () => {
    renderAt('/notifications');
    expect(await screen.findByText('Notifications')).toBeInTheDocument();
  });

  it('renders the Profile screen (regression: profile must load)', async () => {
    renderAt('/profile');
    // Profile content (the mocked user) must appear — not a 404 / blank.
    expect(await screen.findByText('Test Climber')).toBeInTheDocument();
  });

  it('renders another user profile via /profile/:id', async () => {
    renderAt('/profile/other');
    expect(await screen.findByText('Test Climber')).toBeInTheDocument();
  });

  it('renders the create partner request form', async () => {
    renderAt('/requests/new');
    expect(await screen.findByText('Find a climbing partner')).toBeInTheDocument();
  });

  it('renders the create event form', async () => {
    renderAt('/events/new');
    // "competition" is a unique event-kind chip label.
    expect(await screen.findByText('competition')).toBeInTheDocument();
  });

  it('renders the Messages screen on mobile', async () => {
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })) as unknown as typeof window.matchMedia;

    renderAt('/messages');
    expect(await screen.findByRole('heading', { level: 1, name: 'Messages' })).toBeInTheDocument();
  });

  it('redirects unknown routes via catch-all (authed user lands on Feed)', async () => {
    renderAt('/this-route-does-not-exist');
    expect(await screen.findByRole('button', { name: 'Partners' })).toBeInTheDocument();
  });
});
