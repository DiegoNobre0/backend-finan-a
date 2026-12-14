import { PrismaClient } from '@prisma/client';
import prismaClient from '../prisma';
import { AppError } from '../errors/AppError';
import { assertFamilyAccess } from '../utils/familyAuth';
import { normalizeCalendarDate } from '../utils/dateUtils';

interface UpdateTarefaRequest {
  tarefaId: string;
  familyId: string;
  descricao?: string;
  dataVencimento?: Date | string | null;
  concluida?: boolean;
  assignedToUserId?: string | null;
}

export class UpdateTarefaService {
  constructor(private prisma: PrismaClient = prismaClient) {}

  public async execute({ tarefaId, familyId, ...dataToUpdate }: UpdateTarefaRequest) {
    const tarefa = await this.prisma.tarefa.findUnique({ where: { id: tarefaId } });
    assertFamilyAccess(tarefa, familyId, 'Tarefa não encontrada.');

    const data: Record<string, unknown> = {};
    if (dataToUpdate.descricao !== undefined) {
      const clean = dataToUpdate.descricao.trim();
      if (!clean) throw new AppError('Descrição não pode ficar vazia.', 400);
      data.descricao = clean;
    }
    if (dataToUpdate.concluida !== undefined) {
      data.concluida = Boolean(dataToUpdate.concluida);
    }
    if (dataToUpdate.dataVencimento !== undefined) {
      data.dataVencimento = dataToUpdate.dataVencimento
        ? normalizeCalendarDate(dataToUpdate.dataVencimento)
        : null;
    }
    if (dataToUpdate.assignedToUserId !== undefined) {
      if (dataToUpdate.assignedToUserId) {
        const member = await this.prisma.user.findUnique({
          where: { id: dataToUpdate.assignedToUserId },
        });
        assertFamilyAccess(member, familyId, 'Membro não pertence à família.');
      }
      data.assignedToUserId = dataToUpdate.assignedToUserId || null;
    }

    return this.prisma.tarefa.update({
      where: { id: tarefaId },
      data,
      include: {
        assignedTo: {
          select: { id: true, name: true, displayName: true, avatarColor: true },
        },
        user: {
          select: { id: true, name: true, displayName: true, avatarColor: true },
        },
      },
    });
  }
}
