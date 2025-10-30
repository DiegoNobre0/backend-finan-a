import prismaClient from "../prisma";

interface CreateTarefaRequest {
  descricao: string;
  dataVencimento?: Date | string | null;
  userId: string;
}

class CreateTarefaService {
  public async execute({ descricao, dataVencimento, userId }: CreateTarefaRequest) {
    if (!descricao) {
      throw new Error("Descrição é obrigatória.");
    }

    const tarefa = await prismaClient.tarefa.create({
      data: {
        descricao: descricao,
        dataVencimento: dataVencimento ? new Date(dataVencimento) : null,
        concluida: false,
        userId: userId,
      },
    });
    return tarefa;
  }
}
export { CreateTarefaService };