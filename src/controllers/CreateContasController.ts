import { FastifyRequest, FastifyReply } from 'fastify';
import { CreateContasService } from '../services/CreateContasService'; // Use o seu serviço

// Interface para o corpo da requisição
interface ContaBody {
  descricao: string;
  dataRegistro: string; // O JSON virá como string
  pagamento: boolean;
  valorTotal: number; // MUDADO DE 'valor' PARA 'valorTotal'
  categoria: string;
  tipoCadastro: string;
  isParcelado: boolean;
  parcelasTotal?: number;
}

class CreateContaController {
  public async handle(request: FastifyRequest, reply: FastifyReply) {
    try {
      // 1. Pegamos o ID do usuário
      const { sub } = request.user as { sub: string };
      
      // 2. Pegamos os dados do corpo
      const body = request.body as ContaBody;

      // 3. Instanciamos o serviço
      const createContaService = new CreateContasService();

      // 4. Executamos, combinando o body com o userId
      //    e convertendo a data string para objeto Date
      const conta = await createContaService.execute({
        descricao: body.descricao,
        dataRegistro: new Date(body.dataRegistro), // Convertendo string para Date
        pagamento: body.pagamento,
        valorTotal: body.valorTotal, // Usando valorTotal
        categoria: body.categoria,
        tipoCadastro: body.tipoCadastro,
        isParcelado: body.isParcelado,
        parcelasTotal: body.parcelasTotal,
        userId: sub, // Adicionamos o ID do dono
      });

      return reply.status(201).send(conta);

    } catch (error) {
      // Tratamento de erro (caso 'new Date()' falhe ou outro erro ocorra)
      const errorMessage = error instanceof Error ? error.message : 'Erro ao criar conta';
      return reply.status(400).send({ message: errorMessage });
    }
  }
}

export { CreateContaController };