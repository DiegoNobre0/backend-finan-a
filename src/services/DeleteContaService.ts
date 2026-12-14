import { PrismaClient } from '@prisma/client';
import prismaClient from '../prisma';
import { AppError } from '../errors/AppError';
import { assertFamilyAccess } from '../utils/familyAuth';

interface DeleteContaProps {
  id: string;
  familyId: string;
}

export class DeleteContaService {
  constructor(private prisma: PrismaClient = prismaClient) {}

  public async execute({ id, familyId }: DeleteContaProps) {
    if (!id) {
      throw new AppError('ID é obrigatório.', 400);
    }

    const findConta = await this.prisma.conta.findUnique({ where: { id } });
    assertFamilyAccess(findConta, familyId, 'Conta não encontrada.');

    await this.prisma.conta.delete({ where: { id } });
    return { message: 'Conta excluída com sucesso!' };
  }
}
