// src/services/DeleteParcelamentoService.ts

import prismaClient from "../prisma";


interface DeleteParcelamentoRequest {
  contaId: string; // ID de QUALQUER parcela da compra
  userId: string;  // ID do usuário
}

class DeleteParcelamentoService {
  public async execute({ contaId, userId }: DeleteParcelamentoRequest) {
    
    // 1. Busca a parcela informada para encontrar o idCompra
    const parcela = await prismaClient.conta.findUnique({
      where: { id: contaId },
      select: { idCompra: true, userId: true } // Seleciona só o que precisamos
    });

    if (!parcela) {
      throw new Error("Parcela não encontrada.");
    }

    // 2. VERIFICAÇÃO DE SEGURANÇA
    if (parcela.userId !== userId) {
      throw new Error("Não autorizado.");
    }
    
    // 3. Verifica se realmente era uma compra parcelada
    if (!parcela.idCompra) {
        throw new Error("Esta não é uma conta parcelada.");
    }

    // 4. Deleta TODAS as contas com o mesmo idCompra e userId
    const resultado = await prismaClient.conta.deleteMany({
      where: { 
        idCompra: parcela.idCompra,
        userId: userId // Segurança extra
      },
    });

    // resultado.count conterá o número de parcelas deletadas
    return { message: `${resultado.count} parcela(s) deletada(s) com sucesso.` };
  }
}

export { DeleteParcelamentoService };