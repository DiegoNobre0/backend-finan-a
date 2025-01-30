import prismaClient from "../prisma";
import crypto from "crypto";  // Certifique-se de importar o módulo 'crypto' caso ainda não tenha feito isso.

interface CreateContaProps {
    descricao: string;
    dataRegistro: Date;  // Espera um objeto Date
    pagamento: boolean;
    isParcelado: boolean;
    valorTotal: number;
    categoria: string;
    tipoCadastro: string;
    parcelasTotal?: number; // Agora opcional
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
        parcelasTotal = 1 // Se não for informado, assume que é uma única parcela
    }: CreateContaProps) {

        if (parcelasTotal > 1) {
            const valorParcela = parseFloat((valorTotal / parcelasTotal).toFixed(2));
            let parcelas = [];

            // Gera um identificador único para as parcelas
            const idCompra = crypto.randomUUID();

            for (let i = 0; i < parcelasTotal; i++) {
                // Clona a data e ajusta para a próxima parcela
                const dataParcela = new Date(dataRegistro);
                dataParcela.setMonth(dataParcela.getMonth() + i);  // Incrementa o mês

                // Ajusta o dia para o dia 03 de cada mês
                dataParcela.setDate(3);

                const parcela = await prismaClient.conta.create({
                    data: {
                        descricao: `${descricao} (Parcela ${i + 1}/${parcelasTotal})`,
                        dataRegistro: dataParcela,  // Salva como objeto Date
                        pagamento: false,
                        valor: valorParcela,
                        categoria,
                        isParcelado,
                        tipoCadastro,
                        parcelaAtual: i + 1,
                        parcelasTotal: parcelasTotal,
                        idCompra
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
                dataRegistro,  // Salva como objeto Date
                pagamento,
                valor: valorTotal,
                categoria,
                isParcelado,
                tipoCadastro,
                parcelaAtual: null,
                parcelasTotal: null,
                idCompra: null
            }
        });

        return conta;
    }
}

export { CreateContasService };
