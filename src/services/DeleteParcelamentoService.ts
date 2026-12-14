import { PrismaClient } from '@prisma/client';
import prismaClient from '../prisma';
import { AppError } from '../errors/AppError';
import { assertFamilyAccess } from '../utils/familyAuth';

interface DeleteParcelamentoRequest {
  contaId: string;
  familyId: string;
}

export class DeleteParcelamentoService {
  constructor(private prisma: PrismaClient = prismaClient) {}

  public async execute({ contaId, familyId }: DeleteParcelamentoRequest) {
    const parcela = await this.prisma.conta.findUnique({
      where: { id: contaId },
      select: { idCompra: true, familyId: true },
    });

    assertFamilyAccess(parcela, familyId, 'Parcela não encontrada.');
    if (!parcela?.idCompra) {
      throw new AppError('Esta não é uma conta parcelada.', 400);
    }

    const resultado = await this.prisma.conta.deleteMany({
      where: {
        idCompra: parcela.idCompra,
        familyId,
      },
    });

    return { message: `${resultado.count} parcela(s) deletada(s) com sucesso.` };
  }
}
