import { FastifyRequest, FastifyReply } from 'fastify';
import { ListContasService } from '../services/ListContasService';

class ListContasController {
  public async handle(request: FastifyRequest, reply: FastifyReply) {
    
    // 1. Pegamos o ID do usuário (subject 'sub') de dentro do token
    const { sub } = request.user as { sub: string };

    // 2. Instanciamos o serviço
    const listContasService = new ListContasService();

    // 3. Executamos o serviço, passando o ID do usuário
    const contas = await listContasService.execute({ userId: sub });

    return reply.send(contas);
  }
}

export { ListContasController };