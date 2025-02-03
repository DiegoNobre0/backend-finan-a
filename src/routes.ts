import { FastifyInstance, FastifyPluginOptions, FastifyRequest, FastifyReply } from "fastify";
import { CreateContaController } from "./controllers/CreateContasController";
import { ListContasController } from "./controllers/ListContasController";
import { DeleteContaController } from "./controllers/DeleteContaController";
import { EditContaService } from "./controllers/EditContaController";


export async function routes(fastify: FastifyInstance, options: FastifyPluginOptions) {
    fastify.get("/teste", async (request: FastifyRequest, reply: FastifyReply) => {
        return { ok: true };
    });

    fastify.post("/conta", async (request: FastifyRequest, reply: FastifyReply) => {
        return new CreateContaController().handle(request, reply);
    });

    fastify.get("/contas", async (request: FastifyRequest, reply: FastifyReply) => {
        return new ListContasController().handle(request, reply);
    });

    fastify.delete("/conta/:id", async (request: FastifyRequest, reply: FastifyReply) => {
        return new DeleteContaController().handle(request, reply);
    });

    fastify.put("/conta/:id", async (request: FastifyRequest, reply: FastifyReply) => {
        return new EditContaService().handle(request, reply);
    });
    

 

   
}
