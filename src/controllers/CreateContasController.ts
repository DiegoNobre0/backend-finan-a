import { FastifyRequest, FastifyReply } from "fastify";
import { CreateContasService } from "../services/CreateContasService";

class CreateContaController {
    async handle(request: FastifyRequest, reply: FastifyReply) {
        try {
            const { descricao, dataRegistro, pagamento, isParcelado, valor, categoria, tipoCadastro, parcelasTotal } = request.body as {
                descricao: string;
                dataRegistro: string | Date;  // Espera que o frontend envie um objeto Date ou string ISO
                pagamento: boolean;
                isParcelado: boolean;
                valor: number;
                categoria: string;
                tipoCadastro: string;
                parcelasTotal?: number; // Agora é opcional
            };

            // Se dataRegistro for uma string, converte para Date
            const dataRegistroFormatada = dataRegistro instanceof Date ? dataRegistro : new Date(dataRegistro);

            const contaService = new CreateContasService();
            const contaPost = await contaService.execute({
                descricao,
                dataRegistro: dataRegistroFormatada,  // Passa a data corretamente
                pagamento,
                isParcelado,
                valorTotal: valor, // Corrigindo nome do campo para corresponder ao service
                categoria,
                tipoCadastro,
                parcelasTotal: parcelasTotal ?? 1 // Se não for enviado, assume 1 parcela
            });

            return reply.send(contaPost);
        } catch (error: any) {
            reply.status(500).send({ error: "Erro ao criar conta", detalhes: error.message });
        }
    }
}

export { CreateContaController };
