import { FastifyReply, FastifyRequest } from 'fastify';
import { PrismaClient } from '@prisma/client';
import prismaClient from '../prisma';

interface JwtPayload {
  sub?: string;
  familyId?: string;
  name?: string;
  email?: string;
}

export function createAuthMiddleware(prisma: PrismaClient = prismaClient) {
  return async function authMiddleware(request: FastifyRequest, reply: FastifyReply) {
    try {
      await request.jwtVerify();
      const payload = request.user as JwtPayload;

      if (!payload?.sub) {
        return reply.status(401).send({ message: 'Não autorizado: Token inválido.' });
      }

      let familyId = payload.familyId;
      let name = payload.name ?? '';
      let email = payload.email ?? '';

      if (!familyId) {
        const dbUser = await prisma.user.findUnique({
          where: { id: payload.sub },
          select: { familyId: true, name: true, email: true },
        });
        if (!dbUser?.familyId) {
          return reply.status(401).send({ message: 'Não autorizado: Usuário sem família vinculada.' });
        }
        familyId = dbUser.familyId;
        name = dbUser.name;
        email = dbUser.email;
      }

      request.auth = {
        userId: payload.sub,
        familyId,
        name,
        email,
      };
    } catch {
      return reply.status(401).send({ message: 'Não autorizado: Token inválido ou expirado.' });
    }
  };
}

export const authMiddleware = createAuthMiddleware();
