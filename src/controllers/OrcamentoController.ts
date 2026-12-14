import { FastifyReply, FastifyRequest } from 'fastify';
import { PrismaClient } from '@prisma/client';
import prismaClient from '../prisma';
import { OrcamentoService } from '../services/OrcamentoService';
import { getAuthContext } from '../types/auth';

export class OrcamentoController {
  private service: OrcamentoService;

  constructor(prisma: PrismaClient = prismaClient) {
    this.service = new OrcamentoService(prisma);
  }

  public async list(request: FastifyRequest, reply: FastifyReply) {
    const { familyId } = getAuthContext(request);
    const { mes } = request.query as { mes?: string };
    const items = await this.service.listByMonth(familyId, mes);
    return reply.send(items);
  }

  public async upsert(request: FastifyRequest, reply: FastifyReply) {
    const { familyId } = getAuthContext(request);
    const body = request.body as {
      categoria: string;
      valorLimite: number;
      mesReferencia?: string;
      alertaPercentual?: number;
    };
    const item = await this.service.upsert({
      familyId,
      ...body,
    });
    return reply.send(item);
  }

  public async remove(request: FastifyRequest, reply: FastifyReply) {
    const { familyId } = getAuthContext(request);
    const { id } = request.params as { id: string };
    const result = await this.service.remove(id, familyId);
    return reply.send(result);
  }
}
