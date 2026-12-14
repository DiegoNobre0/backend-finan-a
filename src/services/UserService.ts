import crypto from 'crypto';
import { compare, hash } from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import prismaClient from '../prisma';
import { AppError } from '../errors/AppError';
import { FamilyService } from './FamilyService';
import {
  PasswordRecoveryEmailService,
  RecoveryEmailSender,
} from './PasswordRecoveryEmailService';

interface CreateUserRequest {
  name: string;
  email: string;
  password: string;
  displayName?: string;
  avatarColor?: string;
  familyName?: string;
  inviteCode?: string;
}

interface LoginUserRequest {
  identifier?: string;
  name?: string;
  password: string;
}

interface UpdateUserRequest {
  displayName?: string;
  avatarColor?: string;
  notifyPartnerActivity?: boolean;
}

const USER_PUBLIC_SELECT = {
  id: true,
  email: true,
  name: true,
  displayName: true,
  avatarColor: true,
  familyRole: true,
  notifyPartnerActivity: true,
  familyId: true,
  family: {
    select: {
      id: true,
      name: true,
      inviteCode: true,
      members: {
        select: {
          id: true,
          name: true,
          displayName: true,
          avatarColor: true,
          familyRole: true,
        },
        orderBy: { createdAt: 'asc' as const },
      },
    },
  },
};

function hashResetCode(code: string): string {
  return crypto.createHash('sha256').update(code.trim()).digest('hex');
}

export class UserService {
  constructor(
    private prisma: PrismaClient = prismaClient,
    private recoveryEmailSender: RecoveryEmailSender = new PasswordRecoveryEmailService()
  ) {}

  public async login({ identifier, name, password }: LoginUserRequest) {
    const loginKey = (identifier || name || '').trim();
    if (!loginKey || !password) {
      throw new AppError('Usuário/e-mail e senha são obrigatórios.', 400);
    }

    const user = await this.prisma.user.findFirst({
      where: {
        OR: [{ name: loginKey }, { email: loginKey.toLowerCase() }],
      },
    });

    if (!user) {
      throw new AppError('Usuário ou senha inválidos.', 401);
    }

    const isPasswordCorrect = await compare(password, user.password);
    if (!isPasswordCorrect) {
      throw new AppError('Usuário ou senha inválidos.', 401);
    }

    return this.getById(user.id);
  }

  public async create({
    name,
    email,
    password,
    displayName,
    avatarColor,
    familyName,
    inviteCode,
  }: CreateUserRequest) {
    const cleanName = name?.trim();
    const cleanEmail = email?.trim().toLowerCase();

    if (!cleanName || !cleanEmail || !password) {
      throw new AppError('Nome de usuário, e-mail e senha são obrigatórios.', 400);
    }
    if (password.length < 6) {
      throw new AppError('A senha deve ter no mínimo 6 caracteres.', 400);
    }

    const [emailExists, nameExists] = await Promise.all([
      this.prisma.user.findUnique({ where: { email: cleanEmail } }),
      this.prisma.user.findUnique({ where: { name: cleanName } }),
    ]);

    if (emailExists) {
      throw new AppError('Este e-mail já está em uso.', 409);
    }
    if (nameExists) {
      throw new AppError('Este nome de usuário já está em uso.', 409);
    }

    const passwordHash = await hash(password, 8);
    const cleanDisplayName = displayName?.trim() || cleanName;
    const cleanInvite = inviteCode?.trim().toUpperCase();

    let targetFamilyId: string;
    let familyRole: 'OWNER' | 'MEMBER' = 'OWNER';
    let createdFamilyId: string | null = null;

    if (cleanInvite) {
      const family = await this.prisma.family.findUnique({
        where: { inviteCode: cleanInvite },
      });
      if (!family) {
        throw new AppError('Código de convite da família inválido ou não encontrado.', 404);
      }
      targetFamilyId = family.id;
      familyRole = 'MEMBER';
    } else {
      const familyService = new FamilyService(this.prisma);
      const generatedCode = await familyService.generateUniqueInviteCode();
      const createdFamily = await this.prisma.family.create({
        data: {
          name: familyName?.trim() || `Família ${cleanDisplayName}`,
          inviteCode: generatedCode,
        },
      });
      targetFamilyId = createdFamily.id;
      createdFamilyId = createdFamily.id;
    }

    try {
      return await this.prisma.user.create({
        data: {
          name: cleanName,
          email: cleanEmail,
          displayName: cleanDisplayName,
          avatarColor: avatarColor?.trim() || (familyRole === 'OWNER' ? '#0F172A' : '#0EA5E9'),
          password: passwordHash,
          familyRole,
          familyId: targetFamilyId,
        },
        select: USER_PUBLIC_SELECT,
      });
    } catch (error) {
      if (createdFamilyId) {
        await this.prisma.family.delete({ where: { id: createdFamilyId } }).catch(() => undefined);
      }
      throw error;
    }
  }

  public async getById(id: string) {
    return this.prisma.user.findUnique({
      where: { id },
      select: USER_PUBLIC_SELECT,
    });
  }

  public async update(id: string, data: UpdateUserRequest) {
    const updateData: UpdateUserRequest = {};
    if (data.displayName !== undefined) {
      const trimmed = data.displayName.trim();
      if (!trimmed) {
        throw new AppError('Nome de exibição não pode ficar vazio.', 400);
      }
      updateData.displayName = trimmed;
    }
    if (data.avatarColor !== undefined) {
      updateData.avatarColor = data.avatarColor.trim() || '#0F172A';
    }
    if (data.notifyPartnerActivity !== undefined) {
      updateData.notifyPartnerActivity = Boolean(data.notifyPartnerActivity);
    }

    return this.prisma.user.update({
      where: { id },
      data: updateData,
      select: USER_PUBLIC_SELECT,
    });
  }

  public async requestPasswordReset(email: string) {
    const cleanEmail = email?.trim().toLowerCase();
    if (!cleanEmail || !/\S+@\S+\.\S+/.test(cleanEmail)) {
      throw new AppError('Informe um e-mail válido.', 400);
    }

    const user = await this.prisma.user.findUnique({ where: { email: cleanEmail } });
    if (!user) {
      return {
        message: 'Se este e-mail estiver cadastrado, enviaremos seu usuário e o código de troca.',
        delivered: false,
      };
    }

    const code = String(crypto.randomInt(100000, 1000000));
    const resetCodeHash = hashResetCode(code);
    const resetCodeExpiresAt = new Date(Date.now() + 15 * 60 * 1000);

    await this.prisma.user.update({
      where: { id: user.id },
      data: { resetCodeHash, resetCodeExpiresAt },
    });

    const emailResult = await this.recoveryEmailSender.sendRecoveryEmail({
      to: user.email,
      displayName: user.displayName || user.name,
      username: user.name,
      code,
    });

    return {
      message: emailResult.delivered
        ? 'Enviamos seu usuário de login e o código de 6 dígitos para o seu e-mail.'
        : 'SMTP não configurado localmente: o código foi gerado no log do servidor.',
      delivered: emailResult.delivered,
    };
  }

  public async resetPassword({
    email,
    code,
    newPassword,
  }: {
    email: string;
    code: string;
    newPassword: string;
  }) {
    const cleanEmail = email?.trim().toLowerCase();
    const cleanCode = code?.trim();

    if (!cleanEmail || !cleanCode || !newPassword) {
      throw new AppError('E-mail, código e nova senha são obrigatórios.', 400);
    }
    if (newPassword.length < 6) {
      throw new AppError('A nova senha deve ter no mínimo 6 caracteres.', 400);
    }

    const user = await this.prisma.user.findUnique({ where: { email: cleanEmail } });
    if (!user || !user.resetCodeHash || !user.resetCodeExpiresAt) {
      throw new AppError('Código inválido ou expirado.', 400);
    }
    if (new Date(user.resetCodeExpiresAt) <= new Date()) {
      throw new AppError('Código expirado. Solicite um novo código.', 400);
    }

    const providedHash = Buffer.from(hashResetCode(cleanCode), 'hex');
    const storedHash = Buffer.from(user.resetCodeHash, 'hex');
    if (
      providedHash.length !== storedHash.length ||
      !crypto.timingSafeEqual(providedHash, storedHash)
    ) {
      throw new AppError('Código inválido.', 400);
    }

    const passwordHash = await hash(newPassword, 8);
    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        password: passwordHash,
        resetCodeHash: null,
        resetCodeExpiresAt: null,
      },
    });

    return { message: 'Senha redefinida com sucesso! Já pode entrar.' };
  }

  public async changePassword({
    userId,
    currentPassword,
    newPassword,
  }: {
    userId: string;
    currentPassword: string;
    newPassword: string;
  }) {
    if (!currentPassword || !newPassword) {
      throw new AppError('Informe a senha atual e a nova senha.', 400);
    }
    if (newPassword.length < 6) {
      throw new AppError('A nova senha deve ter no mínimo 6 caracteres.', 400);
    }

    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new AppError('Usuário não encontrado.', 404);
    }

    const valid = await compare(currentPassword, user.password);
    if (!valid) {
      throw new AppError('Senha atual incorreta.', 401);
    }

    const passwordHash = await hash(newPassword, 8);
    await this.prisma.user.update({
      where: { id: userId },
      data: { password: passwordHash },
    });

    return { message: 'Senha alterada com sucesso!' };
  }
}
