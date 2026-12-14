import { PrismaClient } from '@prisma/client';
import prismaClient from '../prisma';
import { assertFamilyAccess } from '../utils/familyAuth';

interface TogglePagamentoRequest {
  id: string;
  familyId: string;
}

export class TogglePagamentoService {
  constructor(private prisma: PrismaClient = prismaClient) {}

  public async execute({ id, familyId }: TogglePagamentoRequest) {
    const conta = await this.prisma.conta.findUnique({ where: { id } });
    assertFamilyAccess(conta, familyId, 'Conta não encontrada.');

    return this.prisma.conta.update({
      where: { id },
      data: { pagamento: !conta!.pagamento },
      include: {
        responsavelUser: {
          select: { id: true, name: true, displayName: true, avatarColor: true },
        },
        user: {
          select: { id: true, name: true, displayName: true, avatarColor: true },
        },
      },
    });
  }
}
