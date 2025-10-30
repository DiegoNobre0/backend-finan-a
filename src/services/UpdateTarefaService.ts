import prismaClient from "../prisma";

interface UpdateTarefaRequest {
  tarefaId: string;
  userId: string;
  descricao?: string;
  dataVencimento?: Date | string | null;
  concluida?: boolean;
}

class UpdateTarefaService {
  public async execute({ tarefaId, userId, ...dataToUpdate }: UpdateTarefaRequest) {
    
    // 1. Verifica se a tarefa pertence ao usuário
    const tarefa = await prismaClient.tarefa.findUnique({
      where: { id: tarefaId },
    });
    if (!tarefa) { throw new Error("Tarefa não encontrada."); }
    if (tarefa.userId !== userId) { throw new Error("Não autorizado."); }

    // 2. Prepara os dados de atualização (converte data se necessário)
    const data: {
      descricao?: string;
      dataVencimento?: Date | null;
      concluida?: boolean;
    } = {};

    if (dataToUpdate.descricao !== undefined) data.descricao = dataToUpdate.descricao;
    if (dataToUpdate.concluida !== undefined) data.concluida = dataToUpdate.concluida;
    if (dataToUpdate.dataVencimento !== undefined) {
      data.dataVencimento = dataToUpdate.dataVencimento ? new Date(dataToUpdate.dataVencimento) : null;
    }

    // 3. Atualiza a tarefa
    const tarefaAtualizada = await prismaClient.tarefa.update({
      where: { id: tarefaId },
      data: data,
    });

    return tarefaAtualizada;
  }
}
export { UpdateTarefaService };