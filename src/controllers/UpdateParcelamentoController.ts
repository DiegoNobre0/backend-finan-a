import { FastifyReply, FastifyRequest } from 'fastify';
import { PrismaClient } from '@prisma/client';
import prismaClient from '../prisma';
import { UpdateParcelamentoService } from '../services/UpdateParcelamentoService';
import { getAuthContext } from '../types/auth';

export class UpdateParcelamentoController {
  private service: UpdateParcelamentoService;

  constructor(prisma: PrismaClient = prismaClient) {
    this.service = new UpdateParcelamentoService(prisma);
  }

  public async handle(request: FastifyRequest, reply: FastifyReply) {
    const { familyId } = getAuthContext(request);
    const { id } = request.params as { id: string };
    const { descricao, categoria } = request.body as { descricao?: string; categoria?: string };

    const result = await this.service.execute({
      contaId: id,
      familyId,
      descricao,
      categoria,
    });
    return reply.send(result);
  }
}
