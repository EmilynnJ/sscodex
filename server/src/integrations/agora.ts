import { createRequire } from 'node:module';
import { env } from '../config/env';

const require = createRequire(import.meta.url);
const { RtcRole, RtcTokenBuilder } = require('agora-access-token') as typeof import('agora-access-token');

export function buildAgoraToken(readingId: number, userId: number) {
  const channelName = `reading_${readingId}`;
  const expiresAt = Math.floor(Date.now() / 1000) + 3600;

  if (!env.AGORA_APP_ID || !env.AGORA_APP_CERTIFICATE) {
    return {
      appId: env.AGORA_APP_ID ?? 'demo-agora-app-id',
      channelName,
      token: `demo-token-${readingId}-${userId}`,
      expiresAt
    };
  }

  return {
    appId: env.AGORA_APP_ID,
    channelName,
    token: RtcTokenBuilder.buildTokenWithUid(
      env.AGORA_APP_ID,
      env.AGORA_APP_CERTIFICATE,
      channelName,
      userId,
      RtcRole.PUBLISHER,
      expiresAt
    ),
    expiresAt
  };
}
