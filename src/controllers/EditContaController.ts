import { FastifyReply, FastifyRequest } from 'fastify';
import { PrismaClient } from '@prisma/client';
import prismaClient from '../prisma';
import { UpdateContasService } from '../services/EditContaService';
import { PushNotificationService } from '../services/PushNotificationService';
import { getAuthContext } from '../types/auth';

export class EditContaController {
  private service: UpdateContasService;

  constructor(prisma: PrismaClient = prismaClient, pushService?: PushNotificationService) {
    this.service = new UpdateContasService(prisma, pushService);
  }

  public async handle(request: FastifyRequest, reply: FastifyReply) {
    const { familyId } = getAuthContext(request);
    const { id } = request.params as { id: string };
    const body = request.body as {
      descricao?: string;
      dataRegistro?: Date | string;
      pagamento?: boolean;
      valor?: number;
      categoria?: string;
      tipoCadastro?: string;
      responsavelScope?: string;
      responsavelUserId?: string | null;
    };

    const updatedConta = await this.service.execute({
      id,
      familyId,
      ...body,
    });

    return reply.status(200).send(updatedConta);
  }
}
