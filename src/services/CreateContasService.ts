// 1. Mudei o import para ser consistente com os outros serviços

import crypto from "crypto"; 
import prismaClient from "../prisma";

interface CreateContaProps {
    descricao: string;
    dataRegistro: Date;
    pagamento: boolean;
    isParcelado: boolean;
    valorTotal: number;
    categoria: string;
    tipoCadastro: string;
    parcelasTotal?: number;
    userId: string; // 2. ADICIONADO: O ID do dono da conta
}

class CreateContasService {
    async execute({
        descricao,
        dataRegistro,
        pagamento,
        isParcelado,
        valorTotal,
        categoria,
        tipoCadastro,
        parcelasTotal = 1,
        userId // 3. ADICIONADO: Recebendo o userId
    }: CreateContaProps) {

        if (!userId) {
            throw new Error("ID do usuário é obrigatório.");
        }

        if (parcelasTotal > 1) {
            const valorParcela = parseFloat((valorTotal / parcelasTotal).toFixed(2));
            let parcelas = [];
            const idCompra = crypto.randomUUID();

            for (let i = 0; i < parcelasTotal; i++) {
                const dataParcela = new Date(dataRegistro);
                dataParcela.setMonth(dataParcela.getMonth() + i);
                dataParcela.setDate(3); // (Sua lógica de travar no dia 03)

                // 4. Mudei de 'prismaClient' para 'prisma'
                const parcela = await prismaClient.conta.create({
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
        const conta = await prismaClient.conta.create({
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
    }
}

export { CreateContasService };