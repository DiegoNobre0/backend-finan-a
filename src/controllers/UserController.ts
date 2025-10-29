// src/controllers/UserController.ts
import { FastifyRequest, FastifyReply } from 'fastify';
import { UserService } from '../services/UserService';

export class UserController {

  async login(request: FastifyRequest, reply: FastifyReply) {
    const { name, password } = request.body as any; 
    const userService = new UserService();
    try {
      const user = await userService.login({ name, password });
      // Adiciona verificação caso user seja null (improvável mas seguro)
      if (!user) { return reply.status(401).send({ message: 'Nome de usuário ou senha inválidos.' }); }
      const token = await reply.jwtSign(
          // Garante que user.name e user.email existem
          { name: user.name ?? '', email: user.email ?? '' }, 
          { sub: user.id, expiresIn: '7d' }
      );
      return reply.status(200).send({ token });
    } catch (error: any) {
      return reply.status(401).send({ message: error.message || 'Nome de usuário ou senha inválidos.' }); 
    }
  }
  
  // Método create ATUALIZADO
  async create(request: FastifyRequest, reply: FastifyReply) {
    // Pega o email inicial opcional do corpo
    const { name, email, password, initialNotificationEmail } = request.body as any; 
    
    // Validação básica de entrada
    if (!name || !email || !password) {
        return reply.status(400).send({ message: 'Nome, email e senha são obrigatórios.' });
    }

    const userService = new UserService();
    try {
      // Passa o email inicial para o serviço
      const user = await userService.create({ name, email, password, initialNotificationEmail });
      return reply.status(201).send(user); // Retorna o usuário criado (sem senha)
    } catch (error: any) {
      // Retorna a mensagem de erro específica do serviço (ex: email/nome em uso)
      return reply.status(400).send({ message: error.message || 'Erro desconhecido ao criar usuário.' }); 
    }
  }

  async getMe(request: FastifyRequest, reply: FastifyReply) {
    const { sub } = request.user as { sub: string }; 
    const userService = new UserService();
    try {
        const user = await userService.getById(sub);
        if (!user) {
            return reply.status(404).send({ message: "Usuário não encontrado." });
        }
        return reply.send(user);
    } catch (error) {
        console.error("Erro em getMe:", error);
        return reply.status(500).send({ message: "Erro interno do servidor." });
    }
  }

  // Método updateMe ATUALIZADO
  async updateMe(request: FastifyRequest, reply: FastifyReply) {
    const { sub } = request.user as { sub: string }; 
    // ESPERA 'notificationEmails' como ARRAY no corpo
    const { name, notificationEmails } = request.body as { name?: string; notificationEmails?: string[] }; 

    // Validação: Pelo menos um campo deve ser fornecido
    // E notificationEmails, se fornecido, deve ser um array
    if (name === undefined && notificationEmails === undefined) {
      return reply.status(400).send({ message: "Nenhum dado fornecido para atualização (nome ou notificationEmails)." });
    }
    if (notificationEmails !== undefined && !Array.isArray(notificationEmails)) {
        return reply.status(400).send({ message: "'notificationEmails' deve ser um array de strings." });
    }

    const userService = new UserService();
    try {
        // Passa os dados (name pode ser undefined, notificationEmails pode ser undefined ou array)
        const updatedUser = await userService.update(sub, { name, notificationEmails });
        return reply.send(updatedUser);
    } catch (error: any) {
        console.error("Erro em updateMe:", error);
        return reply.status(500).send({ message: error.message || "Erro ao atualizar perfil." });
    }
  }
}