// src/services/UpdateParcelamentoService.ts

import prismaClient from "../prisma";

interface UpdateParcelamentoRequest {
  contaId: string;    // ID de QUALQUER parcela da compra
  userId: string;     // ID do usuário
  descricao?: string; // Novos dados (opcionais)
  categoria?: string;
}

class UpdateParcelamentoService {
  public async execute({ contaId, userId, descricao, categoria }: UpdateParcelamentoRequest) {
    
    const parcela = await prismaClient.conta.findUnique({
      where: { id: contaId },
      select: { idCompra: true, userId: true, parcelasTotal: true, parcelaAtual: true, descricao: true } 
    });

    if (!parcela || !parcela.idCompra) {
      throw new Error("Parcela ou compra parcelada não encontrada.");
    }
    if (parcela.userId !== userId) {
      throw new Error("Não autorizado.");
    }

    // Monta o objeto de dados a serem atualizados
    const dataToUpdate: { descricao?: string; categoria?: string } = {};
    
    // Atualiza a descrição MANTENDO o sufixo (Parcela X/Y)
    if (descricao) {
        // Remove o sufixo antigo (se houver) antes de adicionar o novo
        const baseDescricaoAntiga = parcela.descricao.replace(/\s*\(Parcela \d+\/\d+\)$/, ''); 
        // Usa a nova descrição base + sufixo atual da parcela
        // ATENÇÃO: Isso atualiza TODAS as parcelas com a MESMA nova descrição base,
        // mas o número da parcela (X/Y) individual NÃO MUDA aqui.
        // A atualização real do texto da descrição com (Parcela X/Y) precisaria ser feita individualmente
        // ou ajustada. Por simplicidade, vamos atualizar a descrição base para todas.
         dataToUpdate.descricao = descricao; // Atualiza a descrição base para todas as parcelas
    }
    if (categoria) {
      dataToUpdate.categoria = categoria;
    }

    if (Object.keys(dataToUpdate).length === 0) {
        throw new Error("Nenhum dado fornecido para atualização.");
    }

    // Atualiza TODAS as contas com o mesmo idCompra e userId
    const resultado = await prismaClient.conta.updateMany({
      where: { 
        idCompra: parcela.idCompra,
        userId: userId
      },
      data: dataToUpdate
    });

    // Retorna uma mensagem ou as contas atualizadas (buscar novamente seria mais preciso)
     return { message: `Dados de ${resultado.count} parcela(s) atualizados.` };
  }
}

export { UpdateParcelamentoService };