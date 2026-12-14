import { FastifyReply, FastifyRequest } from 'fastify';
import { PrismaClient } from '@prisma/client';
import prismaClient from '../prisma';
import { GetSaldoEvolucaoService } from '../services/GetSaldoEvolucaoService';
import { getAuthContext } from '../types/auth';

interface SaldoQuery {
  startDate?: string;
  endDate?: string;
  responsavelScope?: string;
  responsavelUserId?: string;
}

export class GetSaldoEvolucaoController {
  private service: GetSaldoEvolucaoService;

  constructor(prisma: PrismaClient = prismaClient) {
    this.service = new GetSaldoEvolucaoService(prisma);
  }

  public async handle(request: FastifyRequest, reply: FastifyReply) {
    const { familyId } = getAuthContext(request);
    const { startDate, endDate, responsavelScope, responsavelUserId } = request.query as SaldoQuery;

    const saldoEvolucao = await this.service.execute({
      familyId,
      startDate,
      endDate,
      responsavelScope,
      responsavelUserId,
    });
    return reply.send(saldoEvolucao);
  }
}
