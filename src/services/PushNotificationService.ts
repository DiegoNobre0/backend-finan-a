import { PrismaClient } from '@prisma/client';
import * as webpushModule from 'web-push';
import prismaClient from '../prisma';
import { AppError } from '../errors/AppError';

export interface PushNotificationPayload {
  title: string;
  body: string;
  url?: string;
  tag?: string;
}

export interface WebPushSender {
  sendNotification: (
    subscription: { endpoint: string; keys: { p256dh: string; auth: string } },
    payload: string
  ) => Promise<unknown>;
}

interface SubscribeInput {
  userId: string;
  familyId: string;
  endpoint: string;
  keys: { p256dh: string; auth: string };
  deviceLabel?: string;
}

const webpush = (webpushModule as unknown as { default?: typeof webpushModule }).default ?? webpushModule;

let vapidConfigured = false;

function ensureVapidConfigured(): boolean {
  const publicKey = process.env.VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT || 'mailto:contato@nobre.app';

  if (!publicKey || !privateKey) {
    return false;
  }

  if (!vapidConfigured) {
    webpush.setVapidDetails(subject, publicKey, privateKey);
    vapidConfigured = true;
  }
  return true;
}

export class PushNotificationService {
  constructor(
    private prisma: PrismaClient = prismaClient,
    private sender?: WebPushSender
  ) {}

  public getVapidConfig(): { publicKey: string | null; enabled: boolean } {
    const publicKey = process.env.VAPID_PUBLIC_KEY || null;
    const enabled = Boolean(publicKey && process.env.VAPID_PRIVATE_KEY);
    return { publicKey, enabled };
  }

  public async subscribe({ userId, familyId, endpoint, keys, deviceLabel }: SubscribeInput) {
    if (!endpoint || !keys?.p256dh || !keys?.auth) {
      throw new AppError('Dados de inscrição Push inválidos.', 400);
    }

    return this.prisma.pushSubscription.upsert({
      where: { endpoint },
      create: {
        endpoint,
        p256dh: keys.p256dh,
        auth: keys.auth,
        deviceLabel: deviceLabel?.trim() || 'Dispositivo',
        userId,
        familyId,
      },
      update: {
        p256dh: keys.p256dh,
        auth: keys.auth,
        deviceLabel: deviceLabel?.trim() || 'Dispositivo',
        userId,
        familyId,
      },
    });
  }

  public async unsubscribe(userId: string, endpoint: string) {
    if (!endpoint) {
      throw new AppError('Endpoint é obrigatório.', 400);
    }
    const existing = await this.prisma.pushSubscription.findUnique({ where: { endpoint } });
    if (!existing || existing.userId !== userId) {
      return { removed: false };
    }
    await this.prisma.pushSubscription.delete({ where: { endpoint } });
    return { removed: true };
  }

  public async listUserDevices(userId: string) {
    return this.prisma.pushSubscription.findMany({
      where: { userId },
      select: { id: true, endpoint: true, deviceLabel: true, createdAt: true, updatedAt: true },
      orderBy: { updatedAt: 'desc' },
    });
  }

  public async sendToSubscriptions(
    subscriptions: Array<{ id: string; endpoint: string; p256dh: string; auth: string }>,
    payload: PushNotificationPayload
  ) {
    if (subscriptions.length === 0) {
      return { sent: 0, failed: 0, removed: 0 };
    }

    const activeSender = this.sender ?? (ensureVapidConfigured() ? webpush : null);
    if (!activeSender) {
      return { sent: 0, failed: 0, removed: 0 };
    }

    const angularNotificationPayload = JSON.stringify({
      notification: {
        title: payload.title,
        body: payload.body,
        icon: 'assets/icons/icon-192x192.png',
        badge: 'assets/icons/icon-192x192.png',
        tag: payload.tag || 'financas-nobre',
        data: {
          url: payload.url || '/tabs/home',
          onActionClick: {
            default: {
              operation: 'navigateLastFocusedOrOpen',
              url: payload.url || '/tabs/home',
            },
          },
        },
      },
    });

    let sent = 0;
    let failed = 0;
    let removed = 0;

    await Promise.all(
      subscriptions.map(async (sub) => {
        try {
          await activeSender.sendNotification(
            {
              endpoint: sub.endpoint,
              keys: { p256dh: sub.p256dh, auth: sub.auth },
            },
            angularNotificationPayload
          );
          sent += 1;
        } catch (err: any) {
          failed += 1;
          const statusCode = err?.statusCode;
          if (statusCode === 404 || statusCode === 410) {
            removed += 1;
            await this.prisma.pushSubscription.delete({ where: { id: sub.id } }).catch(() => undefined);
          }
        }
      })
    );

    return { sent, failed, removed };
  }

  public async sendTestToUser(userId: string) {
    const subs = await this.prisma.pushSubscription.findMany({ where: { userId } });
    if (subs.length === 0) {
      throw new AppError('Nenhum dispositivo com notificação ativada para este usuário.', 404);
    }
    const result = await this.sendToSubscriptions(subs, {
      title: 'Finanças Nobre',
      body: 'Notificações ativadas neste celular! Você receberá alertas de vencimentos, orçamento e lançamentos.',
      url: '/tabs/home',
      tag: 'push-test',
    });
    return { ...result, totalDevices: subs.length };
  }

  public async notifyPartner(
    familyId: string,
    actorUserId: string,
    payload: PushNotificationPayload
  ) {
    const partners = await this.prisma.user.findMany({
      where: {
        familyId,
        id: { not: actorUserId },
        notifyPartnerActivity: true,
      },
      select: { id: true },
    });

    if (partners.length === 0) return { sent: 0, failed: 0, removed: 0 };

    const subs = await this.prisma.pushSubscription.findMany({
      where: {
        familyId,
        userId: { in: partners.map((p) => p.id) },
      },
    });
    return this.sendToSubscriptions(subs, payload);
  }

  public async notifyFamily(familyId: string, payload: PushNotificationPayload) {
    const subs = await this.prisma.pushSubscription.findMany({
      where: { familyId },
    });
    return this.sendToSubscriptions(subs, payload);
  }
}
