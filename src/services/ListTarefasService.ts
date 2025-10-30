import prismaClient from "../prisma";

interface ListTarefasRequest {
  userId: string;
}

class ListTarefasService {
  public async execute({ userId }: ListTarefasRequest) {
    const tarefas = await prismaClient.tarefa.findMany({
      where: {
        userId: userId,
      },
      orderBy: [ // Ordena por status e depois data
        { concluida: 'asc' },
        { dataVencimento: 'asc' },
      ],
    });
    return tarefas;
  }
}
export { ListTarefasService };