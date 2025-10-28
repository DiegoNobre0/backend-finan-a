// src/services/GetSaldoEvolucaoService.ts

import { endOfDay, startOfDay, eachDayOfInterval, formatISO, parseISO } from 'date-fns'; // Biblioteca para datas
import prismaClient from '../prisma';

interface GetSaldoEvolucaoRequest {
  userId: string;
  startDate?: string; // Formato YYYY-MM-DD
  endDate?: string;   // Formato YYYY-MM-DD
}

interface SaldoPonto {
  data: string; // Formato YYYY-MM-DD
  saldo: number;
}

class GetSaldoEvolucaoService {
  public async execute({ userId, startDate, endDate }: GetSaldoEvolucaoRequest): Promise<SaldoPonto[]> {

    // 1. Define o período de busca (padrão: últimos 90 dias se não especificado)
    const dataFim = endDate ? endOfDay(parseISO(endDate)) : endOfDay(new Date());
    const dataInicio = startDate ? startOfDay(parseISO(startDate)) : startOfDay(new Date(dataFim.getTime() - 90 * 24 * 60 * 60 * 1000));

    // 2. Busca TODAS as contas PAGAS do usuário ATÉ a data final do período
    const contasPagas = await prismaClient.conta.findMany({
      where: {
        userId: userId,
        pagamento: true,
        dataRegistro: {
          lte: dataFim, // Pega tudo até o fim do período
        }
      },
      orderBy: {
        dataRegistro: 'asc', // Ordena da mais antiga para a mais nova
      },
      select: {
        valor: true,
        tipoCadastro: true,
        dataRegistro: true
      }
    });

    // 3. Calcula o Saldo Acumulado dia a dia
    const saldoPorDia: { [key: string]: number } = {}; // Chave 'YYYY-MM-DD'
    let saldoAtual = 0;

    // Calcula o saldo inicial ANTES do período começar (necessário para o gráfico)
    for (const conta of contasPagas) {
        if (conta.dataRegistro < dataInicio) {
             saldoAtual += (conta.tipoCadastro === 'INCOME' ? conta.valor : -conta.valor);
        } else {
            // Se a conta já está dentro do período, paramos de calcular o saldo inicial
            break; 
        }
    }
    
    // Agora processa as contas DENTRO do período
    const diasNoIntervalo = eachDayOfInterval({ start: dataInicio, end: dataFim });
    let indiceContas = contasPagas.findIndex(c => c.dataRegistro >= dataInicio); // Acha a primeira conta dentro do período

    for (const dia of diasNoIntervalo) {
      const diaFormatado = formatISO(dia, { representation: 'date' }); // 'YYYY-MM-DD'

      // Processa todas as contas daquele dia
      while (indiceContas >= 0 && indiceContas < contasPagas.length && startOfDay(contasPagas[indiceContas].dataRegistro).getTime() === dia.getTime()) {
        const conta = contasPagas[indiceContas];
        saldoAtual += (conta.tipoCadastro === 'INCOME' ? conta.valor : -conta.valor);
        indiceContas++;
      }
      
      saldoPorDia[diaFormatado] = saldoAtual;
    }

    // 4. Formata a saída
    const resultado: SaldoPonto[] = Object.entries(saldoPorDia).map(([data, saldo]) => ({
      data: data,
      saldo: parseFloat(saldo.toFixed(2)) // Arredonda para 2 casas decimais
    }));

    return resultado;
  }
}

export { GetSaldoEvolucaoService };