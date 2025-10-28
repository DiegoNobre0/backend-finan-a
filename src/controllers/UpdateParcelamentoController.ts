// src/controllers/UpdateParcelamentoController.ts
import { FastifyRequest, FastifyReply } from 'fastify';
import { UpdateParcelamentoService } from '../services/UpdateParcelamentoService';

class UpdateParcelamentoController {
  public async handle(request: FastifyRequest, reply: FastifyReply) {
    
    const { sub } = request.user as { sub: string }; // ID do usuário
    const { id } = request.params as { id: string }; // ID da parcela clicada
    const { descricao, categoria } = request.body as { descricao?: string; categoria?: string }; // Dados do corpo

    const updateParcelamentoService = new UpdateParcelamentoService();

    const result = await updateParcelamentoService.execute({ 
        contaId: id, 
        userId: sub, 
        descricao, 
        categoria 
    });

    return reply.send(result);
  }
}

export { UpdateParcelamentoController };