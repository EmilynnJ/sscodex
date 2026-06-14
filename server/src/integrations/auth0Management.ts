import { env, isProduction } from '../config/env';

type ReaderAuth0Input = {
  email: string;
  fullName: string;
  password: string;
};

async function getManagementToken() {
  if (!env.AUTH0_DOMAIN || !env.AUTH0_MANAGEMENT_CLIENT_ID || !env.AUTH0_MANAGEMENT_CLIENT_SECRET) {
    if (isProduction) throw new Error('Auth0 Management API credentials are required in production');
    return null;
  }

  const response = await fetch(`https://${env.AUTH0_DOMAIN}/oauth/token`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      grant_type: 'client_credentials',
      client_id: env.AUTH0_MANAGEMENT_CLIENT_ID,
      client_secret: env.AUTH0_MANAGEMENT_CLIENT_SECRET,
      audience: `https://${env.AUTH0_DOMAIN}/api/v2/`
    })
  });

  if (!response.ok) throw new Error('Failed to authenticate with Auth0 Management API');
  const body = (await response.json()) as { access_token: string };
  return body.access_token;
}

export async function createAuth0Reader(input: ReaderAuth0Input) {
  const token = await getManagementToken();
  if (!token) {
    return { auth0Id: `auth0|reader-${Date.now()}` };
  }

  const response = await fetch(`https://${env.AUTH0_DOMAIN}/api/v2/users`, {
    method: 'POST',
    headers: {
      authorization: `Bearer ${token}`,
      'content-type': 'application/json'
    },
    body: JSON.stringify({
      connection: 'Username-Password-Authentication',
      email: input.email,
      name: input.fullName,
      password: input.password,
      email_verified: false
    })
  });

  if (!response.ok) throw new Error('Failed to create Auth0 reader account');
  const body = (await response.json()) as { user_id: string };
  return { auth0Id: body.user_id };
}
