import { PrismaClient } from '@prisma/client';
import prismaClient from '../prisma';
import { parseMonthRange } from '../utils/dateUtils';

interface ListContasRequest {
  familyId: string;
  responsavelScope?: string;
  responsavelUserId?: string;
  mes?: string;
}

export class ListContasService {
  constructor(private prisma: PrismaClient = prismaClient) {}

  public async execute({ familyId, responsavelScope, responsavelUserId, mes }: ListContasRequest) {
    const where: Record<string, unknown> = { familyId };

    if (responsavelScope === 'CASA') {
      where.responsavelScope = 'CASA';
    } else if (responsavelUserId) {
      where.responsavelScope = 'INDIVIDUAL';
      where.responsavelUserId = responsavelUserId;
    }

    if (mes) {
      const { start, end } = parseMonthRange(mes);
      where.dataRegistro = { gte: start, lte: end };
    }

    return this.prisma.conta.findMany({
      where,
      include: {
        responsavelUser: {
          select: { id: true, name: true, displayName: true, avatarColor: true },
        },
        user: {
          select: { id: true, name: true, displayName: true, avatarColor: true },
        },
      },
      orderBy: [{ dataRegistro: 'desc' }, { createdAt: 'desc' }],
    });
  }
}
