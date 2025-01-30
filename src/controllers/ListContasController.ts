// import { FastifyRequest, FastifyReply } from "fastify";
// import { ListCommentsService } from "../services/ListCommentsService";

// class ListComentsController{
//     async handle(request: FastifyRequest, reply: FastifyReply){
//         const listCommentsService = new ListCommentsService();

//         const commnetsList = await listCommentsService.execute();

//         reply.send(commnetsList);
//     }
// }


// export {ListComentsController}

import { FastifyRequest, FastifyReply } from "fastify";
import { ListContasService } from "../services/ListContasService";


class ListContasController {
    async handle(request: FastifyRequest, reply: FastifyReply) {
        // const { id_post } = request.query as { id_post: string }; // Obtendo id_post da query

        const listContasService = new ListContasService();
        const contsaList = await listContasService.execute();

        reply.send(contsaList);
    }
}

export { ListContasController };
