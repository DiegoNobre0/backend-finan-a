// src/controllers/TogglePagamentoController.ts
import { FastifyRequest, FastifyReply } from 'fastify';
import { TogglePagamentoService } from '../services/TogglePagamentoService';

class TogglePagamentoController {
  public async handle(request: FastifyRequest, reply: FastifyReply) {
    
    const { sub } = request.user as { sub: string }; // ID do usuário
    const { id } = request.params as { id: string }; // ID da conta

    const togglePagamentoService = new TogglePagamentoService();
    

    // O try/catch no server.ts pegará erros (404, 401)
    const contaAtualizada = await togglePagamentoService.execute({ id: id, userId: sub });

    return reply.send(contaAtualizada);
  }
}

export { TogglePagamentoController };