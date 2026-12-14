import { FastifyReply, FastifyRequest } from 'fastify';
import { PrismaClient } from '@prisma/client';
import prismaClient from '../prisma';
import { RecorrenciaService } from '../services/RecorrenciaService';
import { getAuthContext } from '../types/auth';
import { getCompetenciaMes } from '../utils/dateUtils';

export class RecorrenciaController {
  private service: RecorrenciaService;

  constructor(prisma: PrismaClient = prismaClient) {
    this.service = new RecorrenciaService(prisma);
  }

  public async list(request: FastifyRequest, reply: FastifyReply) {
    const { familyId } = getAuthContext(request);
    const items = await this.service.list(familyId);
    return reply.send(items);
  }

  public async create(request: FastifyRequest, reply: FastifyReply) {
    const { userId, familyId } = getAuthContext(request);
    const body = request.body as {
      descricao: string;
      valor: number;
      categoria: string;
      tipoCadastro: 'INCOME' | 'EXPENSE';
      diaVencimento: number;
      responsavelScope?: string;
      responsavelUserId?: string | null;
      dataInicio?: string;
      dataFim?: string | null;
    };

    const created = await this.service.create({
      ...body,
      userId,
      familyId,
    });
    return reply.status(201).send(created);
  }

  public async update(request: FastifyRequest, reply: FastifyReply) {
    const { familyId } = getAuthContext(request);
    const { id } = request.params as { id: string };
    const body = request.body as {
      descricao?: string;
      valor?: number;
      categoria?: string;
      tipoCadastro?: 'INCOME' | 'EXPENSE';
      diaVencimento?: number;
      responsavelScope?: string;
      responsavelUserId?: string | null;
      ativa?: boolean;
    };

    const updated = await this.service.update({ id, familyId, ...body });
    return reply.send(updated);
  }

  public async toggle(request: FastifyRequest, reply: FastifyReply) {
    const { familyId } = getAuthContext(request);
    const { id } = request.params as { id: string };
    const updated = await this.service.toggle(id, familyId);
    return reply.send(updated);
  }

  public async remove(request: FastifyRequest, reply: FastifyReply) {
    const { familyId } = getAuthContext(request);
    const { id } = request.params as { id: string };
    const result = await this.service.remove(id, familyId);
    return reply.send(result);
  }

  public async gerarMes(request: FastifyRequest, reply: FastifyReply) {
    const { familyId } = getAuthContext(request);
    const body = (request.body as { mes?: string } | undefined) ?? {};
    const mes = body.mes || getCompetenciaMes(new Date());
    const result = await this.service.gerarContasDoMes(familyId, mes);
    return reply.send(result);
  }
}
