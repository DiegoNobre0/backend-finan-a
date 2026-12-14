import crypto from 'crypto';
import { PrismaClient } from '@prisma/client';
import prismaClient from '../prisma';
import { AppError } from '../errors/AppError';

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function buildInviteCode(): string {
  const bytes = crypto.randomBytes(6);
  let suffix = '';
  for (let i = 0; i < 6; i++) {
    suffix += CODE_CHARS[bytes[i] % CODE_CHARS.length];
  }
  return `FAM-${suffix}`;
}

export class FamilyService {
  constructor(private prisma: PrismaClient = prismaClient) {}

  public async generateUniqueInviteCode(): Promise<string> {
    for (let attempt = 0; attempt < 5; attempt++) {
      const code = buildInviteCode();
      const existing = await this.prisma.family.findUnique({ where: { inviteCode: code } });
      if (!existing) return code;
    }
    return `FAM-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
  }

  public async getFamily(familyId: string) {
    const family = await this.prisma.family.findUnique({
      where: { id: familyId },
      include: {
        members: {
          select: {
            id: true,
            name: true,
            displayName: true,
            email: true,
            avatarColor: true,
            familyRole: true,
            notifyPartnerActivity: true,
          },
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!family) {
      throw new AppError('Família não encontrada.', 404);
    }

    return family;
  }

  public async updateFamily(familyId: string, name: string) {
    const trimmed = name?.trim();
    if (!trimmed) {
      throw new AppError('Nome da família é obrigatório.', 400);
    }

    return this.prisma.family.update({
      where: { id: familyId },
      data: { name: trimmed },
      include: {
        members: {
          select: {
            id: true,
            name: true,
            displayName: true,
            email: true,
            avatarColor: true,
            familyRole: true,
            notifyPartnerActivity: true,
          },
        },
      },
    });
  }

  public async regenerateInvite(familyId: string) {
    const inviteCode = await this.generateUniqueInviteCode();
    return this.prisma.family.update({
      where: { id: familyId },
      data: { inviteCode },
      select: { id: true, name: true, inviteCode: true },
    });
  }
}
