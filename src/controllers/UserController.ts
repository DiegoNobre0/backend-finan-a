import { FastifyRequest, FastifyReply } from 'fastify'
import { UserService } from '../services/UserService'

export class UserController {

    async login(request: FastifyRequest, reply: FastifyReply) {
        const { email, password } = request.body as any;
        const userService = new UserService();

        try {
            // 1. Chama o serviço para validar o usuário e senha
            const user = await userService.login({ email, password });

            // 2. Se o serviço NÃO deu erro, geramos o Token JWT
            // O 'reply.jwtSign' vem do plugin @fastify/jwt que registramos
            const token = await reply.jwtSign(
                {
                    // Dados que queremos guardar dentro do token
                    name: user.name,
                    email: user.email,
                }, 
                {
                    // 'sub' (subject) é o ID do usuário, é o padrão do JWT
                    sub: user.id,
                    expiresIn: '7d', // Token expira em 7 dias
                }
            );

            // 3. Retorna o token para o cliente
            return reply.status(200).send({ token });

        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Erro desconhecido';
            // Retorna 401 (Não Autorizado) se o login falhar
            return reply.status(401).send({ message: errorMessage }); 
        }
    }
  
  // Método para lidar com a rota de criação
  async create(request: FastifyRequest, reply: FastifyReply) {
    // 1. Pegar os dados do corpo da requisição
    const { name, email, password } = request.body as any // (Vamos melhorar a validação depois)

    // 2. Instanciar o serviço
    const userService = new UserService()

    try {
      // 3. Chamar o serviço para executar a lógica
      const user = await userService.create({ name, email, password })
      
      // 4. Retornar sucesso (201 - Created)
      return reply.status(201).send(user)

    } catch (error) {
      // 5. Se o serviço der um erro (ex: email duplicado), capturamos aqui
      const errorMessage = error instanceof Error ? error.message : 'Erro desconhecido'
      return reply.status(400).send({ message: errorMessage }) // 400 - Bad Request
    }
  }

  // (Aqui ficarão outros métodos: login, getUser, etc.)
}