import { PrismaClient } from '@prisma/client';
import prismaClient from '../prisma';

export class ListTarefasService {
  constructor(private prisma: PrismaClient = prismaClient) {}

  public async execute({ familyId }: { familyId: string }) {
    return this.prisma.tarefa.findMany({
      where: { familyId },
      include: {
        assignedTo: {
          select: { id: true, name: true, displayName: true, avatarColor: true },
        },
        user: {
          select: { id: true, name: true, displayName: true, avatarColor: true },
        },
      },
      orderBy: [{ concluida: 'asc' }, { dataVencimento: 'asc' }, { createdAt: 'desc' }],
    });
  }
}
