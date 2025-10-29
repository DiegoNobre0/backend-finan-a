"use strict";
// 1. Mudei o import para ser consistente com os outros serviços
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
exports.CreateContasService = void 0;
const crypto_1 = __importDefault(require("crypto"));
const prisma_1 = __importDefault(require("../prisma"));
class CreateContasService {
    execute(_a) {
        return __awaiter(this, arguments, void 0, function* ({ descricao, dataRegistro, pagamento, isParcelado, valorTotal, categoria, tipoCadastro, parcelasTotal = 1, userId // 3. ADICIONADO: Recebendo o userId
         }) {
            if (!userId) {
                throw new Error("ID do usuário é obrigatório.");
            }
            if (parcelasTotal > 1) {
                const valorParcela = parseFloat((valorTotal / parcelasTotal).toFixed(2));
                let parcelas = [];
                const idCompra = crypto_1.default.randomUUID();
                for (let i = 0; i < parcelasTotal; i++) {
                    const dataParcela = new Date(dataRegistro);
                    dataParcela.setMonth(dataParcela.getMonth() + i);
                    dataParcela.setDate(3); // (Sua lógica de travar no dia 03)
                    // 4. Mudei de 'prismaClient' para 'prisma'
                    const parcela = yield prisma_1.default.conta.create({
                        data: {
                            descricao: `${descricao} (Parcela ${i + 1}/${parcelasTotal})`,
                            dataRegistro: dataParcela,
                            pagamento: false,
                            valor: valorParcela, // 'valor' é o nome do campo no DB
                            categoria,
                            isParcelado,
                            tipoCadastro,
                            parcelaAtual: i + 1,
                            parcelasTotal: parcelasTotal,
                            idCompra,
                            userId: userId // 5. ADICIONADO: Salvando o dono
                        }
                    });
                    parcelas.push(parcela);
                }
                return parcelas;
            }
            // Se for uma conta única (não parcelada)
            const conta = yield prisma_1.default.conta.create({
                data: {
                    descricao,
                    dataRegistro,
                    pagamento,
                    valor: valorTotal, // 'valor' é o nome do campo no DB
                    categoria,
                    isParcelado,
                    tipoCadastro,
                    parcelaAtual: null,
                    parcelasTotal: null,
                    idCompra: null,
                    userId: userId // 6. ADICIONADO: Salvando o dono
                }
            });
            return conta;
        });
    }
}
exports.CreateContasService = CreateContasService;
