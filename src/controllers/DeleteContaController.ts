import { FastifyReply, FastifyRequest } from 'fastify';
import { PrismaClient } from '@prisma/client';
import prismaClient from '../prisma';
import { DeleteContaService } from '../services/DeleteContaService';
import { getAuthContext } from '../types/auth';

export class DeleteContaController {
  private service: DeleteContaService;

  constructor(prisma: PrismaClient = prismaClient) {
    this.service = new DeleteContaService(prisma);
  }

  public async handle(request: FastifyRequest, reply: FastifyReply) {
    const { familyId } = getAuthContext(request);
    const { id } = request.params as { id: string };
    const result = await this.service.execute({ id, familyId });
    return reply.send(result);
  }
}
