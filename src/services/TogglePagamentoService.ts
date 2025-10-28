// src/services/TogglePagamentoService.ts

import prismaClient from "../prisma";


interface TogglePagamentoRequest {
  id: string;      // ID da conta
  userId: string;  // ID do usuário (para segurança)
}

class TogglePagamentoService {
  public async execute({ id, userId }: TogglePagamentoRequest) {
    
    // 1. Busca a conta
    const conta = await prismaClient.conta.findUnique({
      where: { id: id },
    });

    if (!conta) {
      throw new Error("Conta não encontrada.");
    }

    // 2. VERIFICAÇÃO DE SEGURANÇA
    if (conta.userId !== userId) {
      throw new Error("Não autorizado.");
    }

    // 3. Inverte o status de pagamento
    const novoStatusPagamento = !conta.pagamento;

    // 4. Atualiza APENAS o campo 'pagamento' no banco
    const contaAtualizada = await prismaClient.conta.update({
      where: { id: id },
      data: {
        pagamento: novoStatusPagamento,
      },
    });

    return contaAtualizada;
  }
}

export { TogglePagamentoService };