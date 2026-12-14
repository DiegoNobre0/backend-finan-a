import { FastifyReply, FastifyRequest } from 'fastify';
import { PrismaClient } from '@prisma/client';
import prismaClient from '../prisma';
import { CreateTarefaService } from '../services/CreateTarefaService';
import { PushNotificationService } from '../services/PushNotificationService';
import { getAuthContext } from '../types/auth';

export class CreateTarefaController {
  private service: CreateTarefaService;

  constructor(prisma: PrismaClient = prismaClient, pushService?: PushNotificationService) {
    this.service = new CreateTarefaService(prisma, pushService);
  }

  public async handle(request: FastifyRequest, reply: FastifyReply) {
    const { userId, familyId } = getAuthContext(request);
    const { descricao, dataVencimento, assignedToUserId } = request.body as {
      descricao: string;
      dataVencimento?: string | null;
      assignedToUserId?: string | null;
    };

    const tarefa = await this.service.execute({
      descricao,
      dataVencimento,
      assignedToUserId,
      userId,
      familyId,
    });
    return reply.status(201).send(tarefa);
  }
}
