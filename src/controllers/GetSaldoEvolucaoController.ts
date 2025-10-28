// src/controllers/GetSaldoEvolucaoController.ts
import { FastifyRequest, FastifyReply } from 'fastify';
import { GetSaldoEvolucaoService } from '../services/GetSaldoEvolucaoService';

// Interface para validar os query parameters
interface SaldoQuery {
  startDate?: string;
  endDate?: string;
}

class GetSaldoEvolucaoController {
  public async handle(request: FastifyRequest, reply: FastifyReply) {
    
    const { sub } = request.user as { sub: string }; // ID do usuário
    // Pega as datas dos query parameters (ex: /saldo-evolucao?startDate=...&endDate=...)
    const { startDate, endDate } = request.query as SaldoQuery; 

    const getSaldoEvolucaoService = new GetSaldoEvolucaoService();

    try {
      const saldoEvolucao = await getSaldoEvolucaoService.execute({ userId: sub, startDate, endDate });
      return reply.send(saldoEvolucao);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erro ao buscar evolução do saldo';
      return reply.status(400).send({ message });
    }
  }
}

export { GetSaldoEvolucaoController };