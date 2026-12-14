import { FastifyReply, FastifyRequest } from 'fastify';
import { PrismaClient } from '@prisma/client';
import prismaClient from '../prisma';
import { ListTarefasService } from '../services/ListTarefasService';
import { getAuthContext } from '../types/auth';

export class ListTarefasController {
  private service: ListTarefasService;

  constructor(prisma: PrismaClient = prismaClient) {
    this.service = new ListTarefasService(prisma);
  }

  public async handle(request: FastifyRequest, reply: FastifyReply) {
    const { familyId } = getAuthContext(request);
    const tarefas = await this.service.execute({ familyId });
    return reply.send(tarefas);
  }
}
