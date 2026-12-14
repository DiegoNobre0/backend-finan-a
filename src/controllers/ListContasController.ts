import { FastifyReply, FastifyRequest } from 'fastify';
import { PrismaClient } from '@prisma/client';
import prismaClient from '../prisma';
import { ListContasService } from '../services/ListContasService';
import { getAuthContext } from '../types/auth';

export class ListContasController {
  private service: ListContasService;

  constructor(prisma: PrismaClient = prismaClient) {
    this.service = new ListContasService(prisma);
  }

  public async handle(request: FastifyRequest, reply: FastifyReply) {
    const { familyId } = getAuthContext(request);
    const { responsavelScope, responsavelUserId, mes } = request.query as {
      responsavelScope?: string;
      responsavelUserId?: string;
      mes?: string;
    };

    const contas = await this.service.execute({
      familyId,
      responsavelScope,
      responsavelUserId,
      mes,
    });
    return reply.send(contas);
  }
}
