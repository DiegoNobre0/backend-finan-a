import { FastifyRequest, FastifyReply } from "fastify";
import { DeleteContaService } from "../services/DeleteContaService";

class DeleteContaController {
    async handle(request: FastifyRequest, reply: FastifyReply) {
        const { id } = request.params as { id: string };  // Usando request.params

        const deleteContaController = new DeleteContaService();
        try {
            const result = await deleteContaController.execute({ id });
            reply.send(result);
        } catch (error: any) {
            reply.status(400).send({ error: error.message });  // Retornar erro adequado
        }
    }
}

export { DeleteContaController };
