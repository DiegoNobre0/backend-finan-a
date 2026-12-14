import { FastifyReply, FastifyRequest } from 'fastify';
import { PrismaClient } from '@prisma/client';
import prismaClient from '../prisma';
import { DeleteTarefaService } from '../services/DeleteTarefaService';
import { getAuthContext } from '../types/auth';

export class DeleteTarefaController {
  private service: DeleteTarefaService;

  constructor(prisma: PrismaClient = prismaClient) {
    this.service = new DeleteTarefaService(prisma);
  }

  public async handle(request: FastifyRequest, reply: FastifyReply) {
    const { familyId } = getAuthContext(request);
    const { id } = request.params as { id: string };
    const result = await this.service.execute({ tarefaId: id, familyId });
    return reply.send(result);
  }
}
