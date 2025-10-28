import prismaClient from "../prisma";


interface ListContasRequest {
  userId: string;
}

class ListContasService {
  // Agora 'execute' espera receber o userId
  public async execute({ userId }: ListContasRequest) {
    
    if (!userId) {
      throw new Error("ID do usuário não fornecido.");
    }

    // A MUDANÇA: Adicionamos o 'where' para filtrar
    // pelo 'userId' que recebemos.
    const contas = await prismaClient.conta.findMany({
      where: {
        userId: userId,
      },
      // (Opcional) Ordenar pela data mais recente
      orderBy: {
        dataRegistro: 'desc'
      }
    });

    return contas;
  }
}

export { ListContasService };