type AgoraToken = {
  appId: string;
  channelName: string;
  token: string;
};

export type AgoraSessionHandle = {
  leave: () => Promise<void>;
};

export async function joinAgoraReading(type: 'chat' | 'voice' | 'video', token: AgoraToken, uid: number): Promise<AgoraSessionHandle> {
  if (type === 'chat') {
    const AgoraRTM = await import('agora-rtm-sdk');
    const client = AgoraRTM.default.createInstance(token.appId);
    await client.login({ uid: String(uid), token: token.token });
    const channel = client.createChannel(token.channelName);
    await channel.join();
    return {
      leave: async () => {
        await channel.leave();
        await client.logout();
      }
    };
  }

  const AgoraRTC = await import('agora-rtc-sdk-ng');
  const client = AgoraRTC.default.createClient({ mode: 'rtc', codec: 'vp8' });
  await client.join(token.appId, token.channelName, token.token, uid);
  const microphone = await AgoraRTC.default.createMicrophoneAudioTrack();
  const tracks = type === 'video' ? [microphone, await AgoraRTC.default.createCameraVideoTrack()] : [microphone];
  await client.publish(tracks);

  return {
    leave: async () => {
      tracks.forEach((track) => {
        track.stop();
        track.close();
      });
      await client.leave();
    }
  };
}
