import { FastifyRequest, FastifyReply } from "fastify";
import { UpdateContasService } from "../services/EditContaService";


class UpdateContasController {
    async handle(request: FastifyRequest, reply: FastifyReply) {
        const { id } = request.params as { id: string }; // Obtém o ID da conta pelos parâmetros da rota
        const { descricao, dataRegistro, pagamento, valor, categoria, tipoCadastro } = request.body as {
            descricao?: string;
            dataRegistro?: Date;
            pagamento?: boolean;
            valor?: number;
            categoria?: string;
            tipoCadastro?: string;
        };

        const updateContasService = new UpdateContasService();

        try {
            const updatedConta = await updateContasService.execute({
                id,
                descricao,
                dataRegistro,
                pagamento,
                valor,
                categoria,
                tipoCadastro
            });

            return reply.status(200).send(updatedConta);
        } catch (error: any) {
            return reply.status(400).send({ message: error.message });
        }
    }
}

export { UpdateContasController };
