// src/services/UserService.ts
import { compare, hash } from 'bcryptjs';
import { User } from '@prisma/client'; 
import prismaClient from '../prisma'; // Mantendo seu padrão prismaClient

// Interface CreateUserRequest ATUALIZADA
interface CreateUserRequest {
  name: string;
  email: string;
  password: string;
  initialNotificationEmail?: string; // Campo opcional para o cadastro
}

interface LoginUserRequest {
  name: string;
  password: string;
}

// Interface UpdateUserRequest ATUALIZADA
interface UpdateUserRequest {
  name?: string;
  notificationEmails?: string[]; // AGORA ESPERA UM ARRAY
}

export class UserService {

  async login({ name, password }: LoginUserRequest) { 
    const user = await prismaClient.user.findUnique({ where: { name } });
    if (!user) { throw new Error('Nome de usuário ou senha inválidos.'); }
    const isPasswordCorrect = await compare(password, user.password);
    if (!isPasswordCorrect) { throw new Error('Nome de usuário ou senha inválidos.'); }

    // Retorna dados sem a senha (findUnique novamente com select)
    const userWithoutPassword = await prismaClient.user.findUnique({
       where: { name },
       select: { id: true, email: true, name: true, notificationEmails: true } // Confere se está plural
    });
    // Adiciona verificação caso userWithoutPassword seja null (embora improvável aqui)
    if (!userWithoutPassword) { throw new Error('Usuário não encontrado após validação.'); }
    return userWithoutPassword; 
  }

  // Método create ATUALIZADO
  async create({ name, email, password, initialNotificationEmail }: CreateUserRequest): Promise<Omit<User, 'password'>> {
    const emailAlreadyExists = await prismaClient.user.findUnique({ where: { email } });
    if (emailAlreadyExists) { throw new Error('Este e-mail já está em uso.'); }
    
    // Verifica se o NOME já está em uso (adicionado por causa do @unique)
    const nameAlreadyExists = await prismaClient.user.findUnique({ where: { name } });
    if (nameAlreadyExists) { throw new Error('Este nome de usuário já está em uso.'); }

    const passwordHash = await hash(password, 8);

    const initialEmails: string[] = [];
    if (initialNotificationEmail && /\S+@\S+\.\S+/.test(initialNotificationEmail)) {
       initialEmails.push(initialNotificationEmail);
    } else if (initialNotificationEmail) {
       console.warn(`Email de notificação inicial inválido: ${initialNotificationEmail}`);
    }

    const user = await prismaClient.user.create({
      data: {
        name,
        email,
        password: passwordHash,
        notificationEmails: initialEmails, // Salva o array
      },
      select: { // Retorna sem a senha
        id: true, email: true, name: true, notificationEmails: true 
      }
    });
    return user;
  }

  async getById(id: string): Promise<Omit<User, 'password'> | null> {
    const user = await prismaClient.user.findUnique({
      where: { id },
      select: { id: true, email: true, name: true, notificationEmails: true } // Confere se está plural
    });
    return user;
  }

  // Método update ATUALIZADO
  async update(id: string, data: UpdateUserRequest): Promise<Omit<User, 'password'>> {
     // Validação opcional do array de emails
     let validNotificationEmails: string[] | undefined = undefined;
     if (data.notificationEmails !== undefined) { // Permite passar array vazio [] para limpar
        if (!Array.isArray(data.notificationEmails)) {
            throw new Error("'notificationEmails' deve ser um array.");
        }
        validNotificationEmails = data.notificationEmails.filter(email => 
            email && /\S+@\S+\.\S+/.test(email) 
        );
     }
     
     const updatedUser = await prismaClient.user.update({
        where: { id },
        data: {
            name: data.name, // Atualiza nome se fornecido
            // Atualiza notificationEmails APENAS se foi fornecido no input 'data'
            notificationEmails: validNotificationEmails !== undefined ? [...new Set(validNotificationEmails)] : undefined 
        },
        select: { id: true, email: true, name: true, notificationEmails: true } // Confere se está plural
     });
     return updatedUser;
  }
}