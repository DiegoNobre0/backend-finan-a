import { FastifyRequest } from 'fastify';
import { AppError } from '../errors/AppError';

export interface AuthContext {
  userId: string;
  familyId: string;
  name: string;
  email: string;
}

declare module 'fastify' {
  interface FastifyRequest {
    auth?: AuthContext;
  }
}

export function getAuthContext(request: FastifyRequest): AuthContext {
  if (!request.auth) {
    throw new AppError('Não autorizado.', 401);
  }
  return request.auth;
}
