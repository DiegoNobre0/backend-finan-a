import { FastifyReply, FastifyRequest } from 'fastify';
import { PrismaClient } from '@prisma/client';
import prismaClient from '../prisma';
import { UserService } from '../services/UserService';
import { RecoveryEmailSender } from '../services/PasswordRecoveryEmailService';
import { getAuthContext } from '../types/auth';
import { AppError } from '../errors/AppError';

export class UserController {
  private userService: UserService;

  constructor(
    prisma: PrismaClient = prismaClient,
    recoveryEmailSender?: RecoveryEmailSender
  ) {
    this.userService = new UserService(prisma, recoveryEmailSender);
  }

  public async login(request: FastifyRequest, reply: FastifyReply) {
    const { identifier, name, password, rememberMe } = request.body as {
      identifier?: string;
      name?: string;
      password: string;
      rememberMe?: boolean;
    };

    const user = await this.userService.login({ identifier, name, password });
    if (!user) {
      throw new AppError('Usuário ou senha inválidos.', 401);
    }

    const expiresIn = rememberMe === false ? '7d' : '180d';
    const token = await reply.jwtSign(
      {
        name: user.name,
        email: user.email,
        familyId: user.familyId,
      },
      { sub: user.id, expiresIn }
    );

    return reply.status(200).send({ token, user });
  }

  public async refresh(request: FastifyRequest, reply: FastifyReply) {
    const { userId } = getAuthContext(request);
    const user = await this.userService.getById(userId);
    if (!user) {
      throw new AppError('Usuário não encontrado.', 404);
    }

    const token = await reply.jwtSign(
      {
        name: user.name,
        email: user.email,
        familyId: user.familyId,
      },
      { sub: user.id, expiresIn: '180d' }
    );

    return reply.status(200).send({ token, user });
  }

  public async create(request: FastifyRequest, reply: FastifyReply) {
    const body = request.body as {
      name: string;
      email: string;
      password: string;
      displayName?: string;
      avatarColor?: string;
      familyName?: string;
      inviteCode?: string;
    };

    const user = await this.userService.create(body);
    return reply.status(201).send(user);
  }

  public async getMe(request: FastifyRequest, reply: FastifyReply) {
    const { userId } = getAuthContext(request);
    const user = await this.userService.getById(userId);
    if (!user) {
      throw new AppError('Usuário não encontrado.', 404);
    }
    return reply.send(user);
  }

  public async updateMe(request: FastifyRequest, reply: FastifyReply) {
    const { userId } = getAuthContext(request);
    const { displayName, avatarColor, notifyPartnerActivity } = request.body as {
      displayName?: string;
      avatarColor?: string;
      notifyPartnerActivity?: boolean;
    };

    if (
      displayName === undefined &&
      avatarColor === undefined &&
      notifyPartnerActivity === undefined
    ) {
      throw new AppError('Nenhum dado fornecido para atualização.', 400);
    }

    const updatedUser = await this.userService.update(userId, {
      displayName,
      avatarColor,
      notifyPartnerActivity,
    });
    return reply.send(updatedUser);
  }

  public async forgotPassword(request: FastifyRequest, reply: FastifyReply) {
    const { email } = request.body as { email: string };
    const result = await this.userService.requestPasswordReset(email);
    return reply.status(200).send(result);
  }

  public async resetPassword(request: FastifyRequest, reply: FastifyReply) {
    const body = request.body as { email: string; code: string; newPassword: string };
    const result = await this.userService.resetPassword(body);
    return reply.status(200).send(result);
  }

  public async changePassword(request: FastifyRequest, reply: FastifyReply) {
    const { userId } = getAuthContext(request);
    const body = request.body as { currentPassword: string; newPassword: string };
    const result = await this.userService.changePassword({ userId, ...body });
    return reply.status(200).send(result);
  }
}
