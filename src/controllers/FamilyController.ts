import { FastifyReply, FastifyRequest } from 'fastify';
import { PrismaClient } from '@prisma/client';
import prismaClient from '../prisma';
import { FamilyService } from '../services/FamilyService';
import { getAuthContext } from '../types/auth';

export class FamilyController {
  private familyService: FamilyService;

  constructor(prisma: PrismaClient = prismaClient) {
    this.familyService = new FamilyService(prisma);
  }

  public async get(request: FastifyRequest, reply: FastifyReply) {
    const { familyId } = getAuthContext(request);
    const family = await this.familyService.getFamily(familyId);
    return reply.send(family);
  }

  public async update(request: FastifyRequest, reply: FastifyReply) {
    const { familyId } = getAuthContext(request);
    const { name } = request.body as { name: string };
    const updated = await this.familyService.updateFamily(familyId, name);
    return reply.send(updated);
  }

  public async regenerateInvite(request: FastifyRequest, reply: FastifyReply) {
    const { familyId } = getAuthContext(request);
    const updated = await this.familyService.regenerateInvite(familyId);
    return reply.send(updated);
  }
}
