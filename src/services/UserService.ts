import { compare, hash } from 'bcryptjs'
import { User } from '@prisma/client' // Importa o tipo do Prisma
import prismaClient from '../prisma'

// Interface para definir os dados de criação
interface CreateUserRequest {
  name: string
  email: string
  password: string
}

interface LoginUserRequest {
  email: string;
  password: string;
}

export class UserService {
  async login({ email, password }: LoginUserRequest) {
        // 1. Encontrar o usuário pelo e-mail
        const user = await prismaClient.user.findUnique({
            where: { email },
        });

        if (!user) {
            throw new Error('E-mail ou senha inválidos.');
        }

        // 2. Comparar a senha enviada com o hash salvo no banco
        const isPasswordCorrect = await compare(password, user.password);

        if (!isPasswordCorrect) {
            throw new Error('E-mail ou senha inválidos.');
            // (Usamos a mesma msg de erro para não dar dicas a hackers)
        }

        // 3. Se deu tudo certo, retornamos o usuário
        // (O controller vai usar isso para gerar o token)
        return user;
    }
  // Método para criar um novo usuário
  async create({ name, email, password }: CreateUserRequest): Promise<User> {
    
    // 1. Verificar se o e-mail já está em uso
    const emailAlreadyExists = await prismaClient.user.findUnique({
      where: { email },
    })

    if (emailAlreadyExists) {
      // Usar 'throw new Error' permite que o controller capture o erro
      throw new Error('Este e-mail já está em uso.')
    }

    // 2. Criptografar a senha (nunca salve a senha pura!)
    const passwordHash = await hash(password, 8) // 8 "rounds" de salt

    // 3. Criar o usuário no banco de dados
    const user = await prismaClient.user.create({
      data: {
        name,
        email,
        password: passwordHash,
      },
    })

    // Retornamos o usuário criado (sem a senha)
    // O Prisma não retorna a senha por padrão, o que é bom,
    // mas se retornasse, teríamos que removê-la aqui.
    return user
  }
}