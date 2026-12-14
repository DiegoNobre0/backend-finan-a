import { PrismaClient } from '@prisma/client';
import prismaClient from '../prisma';
import { AppError } from '../errors/AppError';
import { assertFamilyAccess } from '../utils/familyAuth';
import { getCompetenciaMes, normalizeCalendarDate } from '../utils/dateUtils';
import { OrcamentoService } from './OrcamentoService';
import { PushNotificationService } from './PushNotificationService';

interface UpdateContaProps {
  id: string;
  familyId: string;
  descricao?: string;
  dataRegistro?: Date | string;
  pagamento?: boolean;
  valor?: number;
  categoria?: string;
  tipoCadastro?: string;
  responsavelScope?: string;
  responsavelUserId?: string | null;
}

export class UpdateContasService {
  constructor(
    private prisma: PrismaClient = prismaClient,
    private pushService?: PushNotificationService
  ) {}

  public async execute({
    id,
    familyId,
    descricao,
    dataRegistro,
    pagamento,
    valor,
    categoria,
    tipoCadastro,
    responsavelScope,
    responsavelUserId,
  }: UpdateContaProps) {
    const contaExists = await this.prisma.conta.findUnique({ where: { id } });
    assertFamilyAccess(contaExists, familyId, 'Conta não encontrada!');

    const data: Record<string, unknown> = {};
    if (descricao !== undefined) {
      const cleanDesc = descricao.trim();
      if (!cleanDesc) throw new AppError('Descrição não pode ficar vazia.', 400);
      data.descricao = cleanDesc;
    }
    if (dataRegistro !== undefined) {
      const normalized = normalizeCalendarDate(dataRegistro);
      data.dataRegistro = normalized;
      data.competenciaMes = getCompetenciaMes(normalized);
    }
    if (pagamento !== undefined) data.pagamento = Boolean(pagamento);
    if (valor !== undefined) {
      if (valor <= 0) throw new AppError('Valor deve ser maior que zero.', 400);
      data.valor = valor;
    }
    if (categoria !== undefined) data.categoria = categoria;
    if (tipoCadastro !== undefined) data.tipoCadastro = tipoCadastro;
    if (responsavelScope !== undefined) {
      const scope = responsavelScope === 'INDIVIDUAL' ? 'INDIVIDUAL' : 'CASA';
      data.responsavelScope = scope;
      if (scope === 'CASA') {
        data.responsavelUserId = null;
      } else if (responsavelUserId) {
        const member = await this.prisma.user.findUnique({ where: { id: responsavelUserId } });
        assertFamilyAccess(member, familyId, 'Responsável não pertence à família.');
        data.responsavelUserId = responsavelUserId;
      }
    }

    const updatedConta = await this.prisma.conta.update({
      where: { id },
      data,
      include: {
        responsavelUser: {
          select: { id: true, name: true, displayName: true, avatarColor: true },
        },
        user: {
          select: { id: true, name: true, displayName: true, avatarColor: true },
        },
      },
    });

    if (updatedConta.tipoCadastro === 'EXPENSE' && this.pushService) {
      const mes = updatedConta.competenciaMes || getCompetenciaMes(updatedConta.dataRegistro);
      const diff =
        contaExists!.categoria === updatedConta.categoria
          ? Math.max(0, updatedConta.valor - contaExists!.valor)
          : updatedConta.valor;
      if (diff > 0) {
        const orcamentoService = new OrcamentoService(this.prisma, this.pushService);
        await orcamentoService
          .checkThresholdAndNotify(familyId, updatedConta.categoria, mes, diff)
          .catch(() => undefined);
      }
    }

    return updatedConta;
  }
}
