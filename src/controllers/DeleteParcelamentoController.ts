// src/controllers/DeleteParcelamentoController.ts
import { FastifyRequest, FastifyReply } from 'fastify';
import { DeleteParcelamentoService } from '../services/DeleteParcelamentoService';

class DeleteParcelamentoController {
  public async handle(request: FastifyRequest, reply: FastifyReply) {
    
    const { sub } = request.user as { sub: string }; // ID do usuário
    const { id } = request.params as { id: string }; // ID da parcela clicada

    const deleteParcelamentoService = new DeleteParcelamentoService();

    const result = await deleteParcelamentoService.execute({ contaId: id, userId: sub });

    return reply.send(result);
  }
}

export { DeleteParcelamentoController };