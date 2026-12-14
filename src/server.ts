import Fastify, { FastifyInstance } from 'fastify';
import cors from '@fastify/cors';
import jwt from '@fastify/jwt';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';
import { routes } from './routes';
import { AppError } from './errors/AppError';
import { WebPushSender } from './services/PushNotificationService';
import { RecoveryEmailSender } from './services/PasswordRecoveryEmailService';

dotenv.config();

export interface BuildAppOptions {
  prisma?: PrismaClient;
  webPushSender?: WebPushSender;
  recoveryEmailSender?: RecoveryEmailSender;
  jwtSecret?: string;
  logger?: boolean;
}

export async function buildApp(options: BuildAppOptions = {}): Promise<FastifyInstance> {
  const app = Fastify({ logger: options.logger ?? process.env.NODE_ENV !== 'test' });

  app.setErrorHandler((error, _request, reply) => {
    if (error instanceof AppError) {
      return reply.status(error.statusCode).send({ message: error.message });
    }
    const statusCode = (error as { statusCode?: number })?.statusCode;
    const message = error instanceof Error ? error.message : 'Erro interno do servidor.';
    return reply.status(statusCode && statusCode >= 400 ? statusCode : 500).send({ message });
  });

  await app.register(cors, {
    origin: true,
    methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  const secret = options.jwtSecret || process.env.JWT_SECRET || 'dev-jwt-secret-change-in-prod';
  await app.register(jwt, { secret });

  await app.register(routes, {
    prisma: options.prisma,
    webPushSender: options.webPushSender,
    recoveryEmailSender: options.recoveryEmailSender,
  });

  return app;
}

if (require.main === module && process.env.NODE_ENV !== 'production') {
  const start = async () => {
    const app = await buildApp({ logger: true });
    try {
      const port = Number(process.env.PORT || 3333);
      await app.listen({ port, host: '0.0.0.0' });
      console.log(`Servidor rodando em http://localhost:${port}`);
    } catch (err) {
      console.error(err);
      process.exit(1);
    }
  };
  start();
}

let cachedAppPromise: Promise<FastifyInstance> | null = null;

async function getServerlessApp(): Promise<FastifyInstance> {
  if (!cachedAppPromise) {
    cachedAppPromise = (async () => {
      const app = await buildApp({ logger: true });
      await app.ready();
      return app;
    })().catch((err) => {
      cachedAppPromise = null;
      throw err;
    });
  }
  return cachedAppPromise;
}

export default async function handler(req: any, res: any) {
  const app = await getServerlessApp();
  app.server.emit('request', req, res);
}
