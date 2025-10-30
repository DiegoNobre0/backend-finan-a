// src/services/DeleteTarefaService.ts
import prismaClient from "../prisma";

interface DeleteTarefaRequest {
  tarefaId: string;
  userId: string;
}

class DeleteTarefaService {
  public async execute({ tarefaId, userId }: DeleteTarefaRequest) {
    const tarefa = await prismaClient.tarefa.findUnique({
      where: { id: tarefaId },
    });

    if (!tarefa) { throw new Error("Tarefa não encontrada."); }
    if (tarefa.userId !== userId) { throw new Error("Não autorizado."); }

    await prismaClient.tarefa.delete({
      where: { id: tarefaId },
    });
    
    return { message: "Tarefa deletada com sucesso." };
  }
}
export { DeleteTarefaService };