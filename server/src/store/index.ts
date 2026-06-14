import { env } from '../config/env';
import { createDemoStore, type AppStore } from './demoStore';
import { createDrizzleStore } from './drizzleStore';

export function createStore(options: { nodeEnv?: string; databaseUrl?: string | null } = {}): AppStore {
  const nodeEnv = options.nodeEnv ?? env.NODE_ENV;
  const databaseUrl = Object.prototype.hasOwnProperty.call(options, 'databaseUrl') ? options.databaseUrl : env.DATABASE_URL;

  if (nodeEnv === 'test' && !Object.prototype.hasOwnProperty.call(options, 'databaseUrl')) {
    return createDemoStore();
  }

  if (databaseUrl) {
    return createDrizzleStore(databaseUrl) as AppStore;
  }

  if (nodeEnv === 'production') {
    throw new Error('DATABASE_URL is required in production');
  }

  return createDemoStore();
}
