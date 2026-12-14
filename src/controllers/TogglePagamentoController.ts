import { FastifyReply, FastifyRequest } from 'fastify';
import { PrismaClient } from '@prisma/client';
import prismaClient from '../prisma';
import { TogglePagamentoService } from '../services/TogglePagamentoService';
import { getAuthContext } from '../types/auth';

export class TogglePagamentoController {
  private service: TogglePagamentoService;

  constructor(prisma: PrismaClient = prismaClient) {
    this.service = new TogglePagamentoService(prisma);
  }

  public async handle(request: FastifyRequest, reply: FastifyReply) {
    const { familyId } = getAuthContext(request);
    const { id } = request.params as { id: string };
    const contaAtualizada = await this.service.execute({ id, familyId });
    return reply.send(contaAtualizada);
  }
}
