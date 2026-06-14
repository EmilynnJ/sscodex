// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppRoutes } from './App';

vi.mock('./agora', () => ({
  joinAgoraReading: vi.fn().mockResolvedValue({ leave: vi.fn() })
}));

const demoReader = {
  id: 2,
  fullName: 'Luna Rose',
  username: 'luna',
  role: 'reader',
  bio: 'Clear, compassionate guidance.',
  specialties: ['Love', 'Career'],
  profileImage: null,
  pricingChat: 499,
  pricingVoice: 699,
  pricingVideo: 899,
  accountBalance: 0,
  isOnline: true
};

const demoReading = {
  id: 1,
  readerId: 2,
  clientId: 1,
  type: 'video',
  status: 'accepted',
  pricePerMinute: 899,
  duration: 0,
  totalPrice: 0,
  rating: null,
  review: null
};

beforeEach(() => {
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string) => {
      if (url.includes('/api/readers/2')) {
        return Promise.resolve(new Response(JSON.stringify({ reader: demoReader }), { status: 200 }));
      }
      if (url.includes('/api/readers/online')) {
        return Promise.resolve(new Response(JSON.stringify({ readers: [demoReader] }), { status: 200 }));
      }
      if (url.includes('/api/readers')) {
        return Promise.resolve(new Response(JSON.stringify({ readers: [demoReader] }), { status: 200 }));
      }
      if (url.includes('/api/config/public')) {
        return Promise.resolve(
          new Response(JSON.stringify({ facebookGroupUrl: '#', discordInviteUrl: '#', stripePublishableKey: '' }), { status: 200 })
        );
      }
      if (url.includes('/api/forum/posts')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({ posts: [{ id: 1, userId: 1, title: 'Welcome', content: 'Blessings to the community.', category: 'General', flagCount: 0, createdAt: new Date().toISOString() }] }),
            { status: 200 }
          )
        );
      }
      if (url.includes('/api/premium-messages')) {
        return Promise.resolve(new Response(JSON.stringify({ messages: [] }), { status: 200 }));
      }
      if (url.includes('/api/readings/1/agora-token')) {
        return Promise.resolve(new Response(JSON.stringify({ appId: 'demo', channelName: 'reading_1', token: 'demo', expiresAt: 1 }), { status: 200 }));
      }
      if (url.includes('/api/readings/1/start')) {
        return Promise.resolve(new Response(JSON.stringify({ reading: { ...demoReading, status: 'in_progress' } }), { status: 200 }));
      }
      if (url.includes('/api/readings/1')) {
        return Promise.resolve(new Response(JSON.stringify({ reading: demoReading }), { status: 200 }));
      }
      return Promise.resolve(new Response(JSON.stringify({}), { status: 200 }));
    })
  );
});

function renderRoute(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]} future={{ v7_relativeSplatPath: true, v7_startTransition: true }}>
      <AppRoutes />
    </MemoryRouter>
  );
}

describe('AppRoutes', () => {
  it('renders the public home page with launch copy', async () => {
    renderRoute('/');

    expect(await screen.findAllByText('SoulSeer')).toHaveLength(2);
    expect(screen.getByText('A Community of Gifted Psychics')).toBeInTheDocument();
  });

  it('does not expose deferred route navigation', async () => {
    renderRoute('/');
    await screen.findByText('A Community of Gifted Psychics');

    expect(screen.queryByText('Shop')).not.toBeInTheDocument();
    expect(screen.queryByText('Live')).not.toBeInTheDocument();
    expect(screen.queryByText('Gifts')).not.toBeInTheDocument();
    expect(screen.queryByText('Messages')).not.toBeInTheDocument();
  });

  it.each([
    ['/readers', 'Browse Readers'],
    ['/readers/2', 'Luna Rose'],
    ['/about', 'About SoulSeer'],
    ['/community', 'Community Hub'],
    ['/login', 'Login / Sign Up'],
    ['/dashboard', 'Premium Follow-Up Responses'],
    ['/reading/1', 'Live Reading Session'],
    ['/help', 'Help / FAQ']
  ])('renders the launch route %s', async (path, expectedText) => {
    renderRoute(path);

    expect(await screen.findByText(expectedText)).toBeInTheDocument();
  });

  it('renders deferred route requests as not found', async () => {
    renderRoute('/shop');

    expect(await screen.findByText('Page not found')).toBeInTheDocument();
    expect(screen.getByText('This feature is not part of the initial SoulSeer launch.')).toBeInTheDocument();
  });
});
