import { FastifyReply, FastifyRequest } from 'fastify';
import { PrismaClient } from '@prisma/client';
import prismaClient from '../prisma';
import { UpdateTarefaService } from '../services/UpdateTarefaService';
import { getAuthContext } from '../types/auth';
import { AppError } from '../errors/AppError';

export class UpdateTarefaController {
  private service: UpdateTarefaService;

  constructor(prisma: PrismaClient = prismaClient) {
    this.service = new UpdateTarefaService(prisma);
  }

  public async handle(request: FastifyRequest, reply: FastifyReply) {
    const { familyId } = getAuthContext(request);
    const { id } = request.params as { id: string };
    const body = request.body as {
      descricao?: string;
      dataVencimento?: string | null;
      concluida?: boolean;
      assignedToUserId?: string | null;
    };

    if (
      body.descricao === undefined &&
      body.dataVencimento === undefined &&
      body.concluida === undefined &&
      body.assignedToUserId === undefined
    ) {
      throw new AppError('Nenhum dado fornecido para atualização.', 400);
    }

    const tarefaAtualizada = await this.service.execute({
      tarefaId: id,
      familyId,
      ...body,
    });
    return reply.send(tarefaAtualizada);
  }
}
