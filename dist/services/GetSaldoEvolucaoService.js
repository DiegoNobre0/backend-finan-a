"use strict";
// src/services/GetSaldoEvolucaoService.ts
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.GetSaldoEvolucaoService = void 0;
const date_fns_1 = require("date-fns"); // Biblioteca para datas
const prisma_1 = __importDefault(require("../prisma"));
class GetSaldoEvolucaoService {
    execute(_a) {
        return __awaiter(this, arguments, void 0, function* ({ userId, startDate, endDate }) {
            // 1. Define o período de busca (padrão: últimos 90 dias se não especificado)
            const dataFim = endDate ? (0, date_fns_1.endOfDay)((0, date_fns_1.parseISO)(endDate)) : (0, date_fns_1.endOfDay)(new Date());
            const dataInicio = startDate ? (0, date_fns_1.startOfDay)((0, date_fns_1.parseISO)(startDate)) : (0, date_fns_1.startOfDay)(new Date(dataFim.getTime() - 90 * 24 * 60 * 60 * 1000));
            // 2. Busca TODAS as contas PAGAS do usuário ATÉ a data final do período
            const contasPagas = yield prisma_1.default.conta.findMany({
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
            const saldoPorDia = {}; // Chave 'YYYY-MM-DD'
            let saldoAtual = 0;
            // Calcula o saldo inicial ANTES do período começar (necessário para o gráfico)
            for (const conta of contasPagas) {
                if (conta.dataRegistro < dataInicio) {
                    saldoAtual += (conta.tipoCadastro === 'INCOME' ? conta.valor : -conta.valor);
                }
                else {
                    // Se a conta já está dentro do período, paramos de calcular o saldo inicial
                    break;
                }
            }
            // Agora processa as contas DENTRO do período
            const diasNoIntervalo = (0, date_fns_1.eachDayOfInterval)({ start: dataInicio, end: dataFim });
            let indiceContas = contasPagas.findIndex(c => c.dataRegistro >= dataInicio); // Acha a primeira conta dentro do período
            for (const dia of diasNoIntervalo) {
                const diaFormatado = (0, date_fns_1.formatISO)(dia, { representation: 'date' }); // 'YYYY-MM-DD'
                // Processa todas as contas daquele dia
                while (indiceContas >= 0 && indiceContas < contasPagas.length && (0, date_fns_1.startOfDay)(contasPagas[indiceContas].dataRegistro).getTime() === dia.getTime()) {
                    const conta = contasPagas[indiceContas];
                    saldoAtual += (conta.tipoCadastro === 'INCOME' ? conta.valor : -conta.valor);
                    indiceContas++;
                }
                saldoPorDia[diaFormatado] = saldoAtual;
            }
            // 4. Formata a saída
            const resultado = Object.entries(saldoPorDia).map(([data, saldo]) => ({
                data: data,
                saldo: parseFloat(saldo.toFixed(2)) // Arredonda para 2 casas decimais
            }));
            return resultado;
        });
    }
}
exports.GetSaldoEvolucaoService = GetSaldoEvolucaoService;
