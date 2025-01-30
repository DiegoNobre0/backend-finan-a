import { FastifyRequest, FastifyReply } from "fastify";
import { DeleteContaService } from "../services/DeleteContaService";


class DeleteContaController{
    async handle(request: FastifyRequest, reply: FastifyReply){

        const {id} = request.query as {id:string}

        const deleteContaController = new DeleteContaService();

        const comment = await deleteContaController.execute({id});

        reply.send(comment);
    }
}


export {DeleteContaController}