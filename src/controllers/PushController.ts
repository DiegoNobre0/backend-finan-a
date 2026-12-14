import { FastifyReply, FastifyRequest } from 'fastify';
import { PrismaClient } from '@prisma/client';
import prismaClient from '../prisma';
import { PushNotificationService } from '../services/PushNotificationService';
import { getAuthContext } from '../types/auth';

export class PushController {
  private pushService: PushNotificationService;

  constructor(
    prisma: PrismaClient = prismaClient,
    pushService?: PushNotificationService
  ) {
    this.pushService = pushService ?? new PushNotificationService(prisma);
  }

  public async getVapidPublicKey(_request: FastifyRequest, reply: FastifyReply) {
    return reply.send(this.pushService.getVapidConfig());
  }

  public async subscribe(request: FastifyRequest, reply: FastifyReply) {
    const { userId, familyId } = getAuthContext(request);
    const { endpoint, keys, deviceLabel } = request.body as {
      endpoint: string;
      keys: { p256dh: string; auth: string };
      deviceLabel?: string;
    };

    const subscription = await this.pushService.subscribe({
      userId,
      familyId,
      endpoint,
      keys,
      deviceLabel,
    });
    return reply.status(201).send(subscription);
  }

  public async unsubscribe(request: FastifyRequest, reply: FastifyReply) {
    const { userId } = getAuthContext(request);
    const { endpoint } = request.body as { endpoint: string };
    const result = await this.pushService.unsubscribe(userId, endpoint);
    return reply.send(result);
  }

  public async listDevices(request: FastifyRequest, reply: FastifyReply) {
    const { userId } = getAuthContext(request);
    const devices = await this.pushService.listUserDevices(userId);
    return reply.send(devices);
  }

  public async sendTest(request: FastifyRequest, reply: FastifyReply) {
    const { userId } = getAuthContext(request);
    const result = await this.pushService.sendTestToUser(userId);
    return reply.send(result);
  }
}
