import { PrismaClient } from '@prisma/client';
import prismaClient from '../prisma';
import { AppError } from '../errors/AppError';
import { assertFamilyAccess } from '../utils/familyAuth';
import { normalizeCalendarDate } from '../utils/dateUtils';
import { PushNotificationService } from './PushNotificationService';

interface CreateTarefaRequest {
  descricao: string;
  dataVencimento?: Date | string | null;
  assignedToUserId?: string | null;
  userId: string;
  familyId: string;
}

export class CreateTarefaService {
  constructor(
    private prisma: PrismaClient = prismaClient,
    private pushService?: PushNotificationService
  ) {}

  public async execute({
    descricao,
    dataVencimento,
    assignedToUserId,
    userId,
    familyId,
  }: CreateTarefaRequest) {
    const cleanDesc = descricao?.trim();
    if (!cleanDesc) {
      throw new AppError('Descrição é obrigatória.', 400);
    }

    if (assignedToUserId) {
      const member = await this.prisma.user.findUnique({ where: { id: assignedToUserId } });
      assertFamilyAccess(member, familyId, 'Membro não pertence à família.');
    }

    const tarefa = await this.prisma.tarefa.create({
      data: {
        descricao: cleanDesc,
        dataVencimento: dataVencimento ? normalizeCalendarDate(dataVencimento) : null,
        concluida: false,
        assignedToUserId: assignedToUserId || null,
        userId,
        familyId,
      },
      include: {
        assignedTo: {
          select: { id: true, name: true, displayName: true, avatarColor: true },
        },
        user: {
          select: { id: true, name: true, displayName: true, avatarColor: true },
        },
      },
    });

    if (this.pushService) {
      const actorName = tarefa.user?.displayName || tarefa.user?.name || 'Alguém';
      await this.pushService
        .notifyPartner(familyId, userId, {
          title: `${actorName} adicionou uma tarefa`,
          body: cleanDesc,
          url: '/tabs/tarefas',
          tag: `new-tarefa-${tarefa.id}`,
        })
        .catch(() => undefined);
    }

    return tarefa;
  }
}
