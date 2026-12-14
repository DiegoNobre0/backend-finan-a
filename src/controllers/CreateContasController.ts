import { FastifyReply, FastifyRequest } from 'fastify';
import { PrismaClient } from '@prisma/client';
import prismaClient from '../prisma';
import { CreateContasService } from '../services/CreateContasService';
import { PushNotificationService } from '../services/PushNotificationService';
import { getAuthContext } from '../types/auth';

interface ContaBody {
  descricao: string;
  dataRegistro: string;
  pagamento: boolean;
  valorTotal?: number;
  valor?: number;
  categoria: string;
  tipoCadastro: string;
  isParcelado: boolean;
  parcelasTotal?: number;
  responsavelScope?: string;
  responsavelUserId?: string | null;
}

export class CreateContaController {
  private createContaService: CreateContasService;

  constructor(prisma: PrismaClient = prismaClient, pushService?: PushNotificationService) {
    this.createContaService = new CreateContasService(prisma, pushService);
  }

  public async handle(request: FastifyRequest, reply: FastifyReply) {
    const { userId, familyId } = getAuthContext(request);
    const body = request.body as ContaBody;

    const conta = await this.createContaService.execute({
      descricao: body.descricao,
      dataRegistro: body.dataRegistro,
      pagamento: body.pagamento,
      valorTotal: Number(body.valorTotal ?? body.valor),
      categoria: body.categoria,
      tipoCadastro: body.tipoCadastro,
      isParcelado: Boolean(body.isParcelado),
      parcelasTotal: body.parcelasTotal ? Number(body.parcelasTotal) : undefined,
      responsavelScope: body.responsavelScope,
      responsavelUserId: body.responsavelUserId,
      userId,
      familyId,
    });

    return reply.status(201).send(conta);
  }
}
