import { PrismaClient } from '@prisma/client';
import prismaClient from '../prisma';
import { assertFamilyAccess } from '../utils/familyAuth';

interface DeleteTarefaRequest {
  tarefaId: string;
  familyId: string;
}

export class DeleteTarefaService {
  constructor(private prisma: PrismaClient = prismaClient) {}

  public async execute({ tarefaId, familyId }: DeleteTarefaRequest) {
    const tarefa = await this.prisma.tarefa.findUnique({ where: { id: tarefaId } });
    assertFamilyAccess(tarefa, familyId, 'Tarefa não encontrada.');

    await this.prisma.tarefa.delete({ where: { id: tarefaId } });
    return { message: 'Tarefa deletada com sucesso.' };
  }
}
