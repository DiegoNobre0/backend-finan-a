import { PrismaClient } from '@prisma/client';
import prismaClient from '../prisma';
import { AppError } from '../errors/AppError';
import { assertFamilyAccess } from '../utils/familyAuth';

interface UpdateParcelamentoRequest {
  contaId: string;
  familyId: string;
  descricao?: string;
  categoria?: string;
}

export class UpdateParcelamentoService {
  constructor(private prisma: PrismaClient = prismaClient) {}

  public async execute({ contaId, familyId, descricao, categoria }: UpdateParcelamentoRequest) {
    const parcela = await this.prisma.conta.findUnique({
      where: { id: contaId },
      select: { idCompra: true, familyId: true },
    });

    assertFamilyAccess(parcela, familyId, 'Parcela não encontrada.');
    if (!parcela?.idCompra) {
      throw new AppError('Esta não é uma compra parcelada.', 400);
    }
    if (!descricao && !categoria) {
      throw new AppError('Nenhum dado fornecido para atualização.', 400);
    }

    const parcelasDaCompra = await this.prisma.conta.findMany({
      where: { idCompra: parcela.idCompra, familyId },
      select: { id: true, parcelaAtual: true, parcelasTotal: true },
    });

    const cleanBase = descricao?.trim().replace(/\s*\(Parcela \d+\/\d+\)$/, '');

    await Promise.all(
      parcelasDaCompra.map((item) =>
        this.prisma.conta.update({
          where: { id: item.id },
          data: {
            ...(cleanBase
              ? {
                  descricao:
                    item.parcelaAtual && item.parcelasTotal
                      ? `${cleanBase} (Parcela ${item.parcelaAtual}/${item.parcelasTotal})`
                      : cleanBase,
                }
              : {}),
            ...(categoria ? { categoria } : {}),
          },
        })
      )
    );

    return { message: `Dados de ${parcelasDaCompra.length} parcela(s) atualizados.` };
  }
}
