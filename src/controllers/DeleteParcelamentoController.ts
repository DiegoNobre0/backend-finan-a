import { FastifyReply, FastifyRequest } from 'fastify';
import { PrismaClient } from '@prisma/client';
import prismaClient from '../prisma';
import { DeleteParcelamentoService } from '../services/DeleteParcelamentoService';
import { getAuthContext } from '../types/auth';

export class DeleteParcelamentoController {
  private service: DeleteParcelamentoService;

  constructor(prisma: PrismaClient = prismaClient) {
    this.service = new DeleteParcelamentoService(prisma);
  }

  public async handle(request: FastifyRequest, reply: FastifyReply) {
    const { familyId } = getAuthContext(request);
    const { id } = request.params as { id: string };
    const result = await this.service.execute({ contaId: id, familyId });
    return reply.send(result);
  }
}
