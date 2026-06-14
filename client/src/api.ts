let accessTokenProvider: (() => Promise<string | null>) | null = null;

export function setAccessTokenProvider(provider: () => Promise<string | null>) {
  accessTokenProvider = provider;
}

export type Reader = {
  id: number;
  fullName: string;
  username: string;
  role: 'reader';
  bio?: string;
  specialties: string[];
  profileImage?: string;
  pricingChat: number;
  pricingVoice: number;
  pricingVideo: number;
  accountBalance: number;
  isOnline: boolean;
};

export type Reading = {
  id: number;
  readerId: number;
  clientId: number;
  type: 'chat' | 'voice' | 'video';
  status: string;
  pricePerMinute: number;
  duration: number;
  totalPrice: number;
  rating: number | null;
  review: string | null;
};

export type ForumPost = {
  id: number;
  userId: number;
  title: string;
  content: string;
  category: string;
  flagCount: number;
  createdAt: string;
  comments?: Array<{ id: number; content: string; userId: number; createdAt: string }>;
};

function demoUserHeader() {
  return typeof localStorage === 'undefined' ? '1' : (localStorage.getItem('soulseer-demo-user') ?? '1');
}

async function json<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = accessTokenProvider ? await accessTokenProvider() : null;
  const response = await fetch(path, {
    ...options,
    headers: {
      'content-type': 'application/json',
      'x-demo-user-id': demoUserHeader(),
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...(options.headers ?? {})
    }
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(body.error ?? 'Request failed');
  }
  return response.json() as Promise<T>;
}

export const api = {
  config: () => json<{ facebookGroupUrl: string; discordInviteUrl: string; stripePublishableKey: string }>('/api/config/public'),
  readers: () => json<{ readers: Reader[] }>('/api/readers'),
  onlineReaders: () => json<{ readers: Reader[] }>('/api/readers/online'),
  reader: (id: string) => json<{ reader: Reader }>(`/api/readers/${id}`),
  me: () => json<{ user: { id: number; role: 'client' | 'reader' | 'admin'; accountBalance: number; fullName: string } }>('/api/auth/me'),
  createReading: (readerId: number, type: 'chat' | 'voice' | 'video') =>
    json<{ reading: Reading }>('/api/readings/on-demand', {
      method: 'POST',
      body: JSON.stringify({ readerId, type })
    }),
  reading: (id: number) => json<{ reading: Reading }>(`/api/readings/${id}`),
  agoraToken: (id: number) => json<{ appId: string; channelName: string; token: string; expiresAt: number }>(`/api/readings/${id}/agora-token`, { method: 'POST' }),
  startReading: (id: number) => json<{ reading: Reading }>(`/api/readings/${id}/start`, { method: 'POST' }),
  endReading: (id: number) => json<{ reading: Reading }>(`/api/readings/${id}/end`, { method: 'POST' }),
  posts: () => json<{ posts: ForumPost[] }>('/api/forum/posts'),
  createPost: (post: { title: string; content: string; category: string }) =>
    json<{ post: ForumPost }>('/api/forum/posts', { method: 'POST', body: JSON.stringify(post) }),
  premiumMessages: () => json<{ messages: Array<{ id: number; content: string; responseContent: string | null; responsePrice: number; isLocked: boolean }> }>('/api/premium-messages'),
  createPremiumMessage: (readerId: number, content: string) =>
    json('/api/premium-messages', { method: 'POST', body: JSON.stringify({ readerId, content }) }),
  unlockPremiumMessage: (id: number) => json(`/api/premium-messages/${id}/unlock`, { method: 'POST' })
};

export function formatMoney(cents: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100);
}
