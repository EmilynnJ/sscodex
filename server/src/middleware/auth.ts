import type { NextFunction, Request, Response } from 'express';
import { auth } from 'express-oauth2-jwt-bearer';
import { env, isProduction } from '../config/env';
import type { AppStore } from '../store/demoStore';
import type { AppUser } from '../types';

declare global {
  namespace Express {
    interface Request {
      currentUser?: AppUser;
    }
  }
}

export function jwtMiddleware() {
  if (!env.AUTH0_DOMAIN || !env.AUTH0_AUDIENCE) {
    return (_request: Request, _response: Response, next: NextFunction) => next();
  }

  const validate = auth({
    issuerBaseURL: `https://${env.AUTH0_DOMAIN}`,
    audience: env.AUTH0_AUDIENCE
  });

  return (request: Request, response: Response, next: NextFunction) => {
    if (!request.header('authorization')) return next();
    return validate(request, response, next);
  };
}

export function attachCurrentUser(store: AppStore) {
  return async (request: Request, _response: Response, next: NextFunction) => {
    const demoUserId = request.header('x-demo-user-id');
    if (!isProduction && demoUserId) {
      request.currentUser = (await store.getUser(Number(demoUserId))) ?? undefined;
      return next();
    }

    const auth0Sub = request.auth?.payload.sub;
    if (auth0Sub) {
      const existing = await store.getUserByAuth0Id(String(auth0Sub));
      if (existing) {
        request.currentUser = existing;
      } else {
        const payload = request.auth!.payload as { email?: string; name?: string; nickname?: string; sub: string };
        request.currentUser = await store.createOrSyncUser({
          auth0Id: String(auth0Sub),
          email: payload.email ?? `${String(auth0Sub).replace(/[^a-zA-Z0-9]/g, '_')}@auth0.soulseer.local`,
          fullName: payload.name ?? payload.nickname ?? 'SoulSeer Client',
          username: payload.nickname
        });
      }
    }

    return next();
  };
}

export function requireAuth(request: Request, response: Response, next: NextFunction) {
  if (!request.currentUser) {
    return response.status(401).json({ error: 'Authentication required' });
  }
  return next();
}

export function requireRole(role: AppUser['role']) {
  return (request: Request, response: Response, next: NextFunction) => {
    if (!request.currentUser) {
      return response.status(401).json({ error: 'Authentication required' });
    }
    if (request.currentUser.role !== role) {
      return response.status(403).json({ error: 'Forbidden' });
    }
    return next();
  };
}
