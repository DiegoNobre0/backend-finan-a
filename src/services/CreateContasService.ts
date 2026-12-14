import crypto from 'crypto';
import { PrismaClient } from '@prisma/client';
import prismaClient from '../prisma';
import { AppError } from '../errors/AppError';
import {
  addMonthsPreservingDay,
  getCompetenciaMes,
  normalizeCalendarDate,
} from '../utils/dateUtils';
import { assertFamilyAccess, formatBRL } from '../utils/familyAuth';
import { PushNotificationService } from './PushNotificationService';
import { OrcamentoService } from './OrcamentoService';

export interface CreateContaProps {
  descricao: string;
  dataRegistro: Date | string;
  pagamento: boolean;
  isParcelado: boolean;
  valorTotal: number;
  categoria: string;
  tipoCadastro: string;
  parcelasTotal?: number;
  responsavelScope?: string;
  responsavelUserId?: string | null;
  userId: string;
  familyId: string;
}

export class CreateContasService {
  constructor(
    private prisma: PrismaClient = prismaClient,
    private pushService?: PushNotificationService
  ) {}

  public async execute(input: CreateContaProps) {
    const {
      descricao,
      dataRegistro,
      pagamento,
      isParcelado,
      valorTotal,
      categoria,
      tipoCadastro,
      parcelasTotal = 1,
      responsavelScope = 'CASA',
      responsavelUserId,
      userId,
      familyId,
    } = input;

    const cleanDesc = descricao?.trim();
    if (!cleanDesc) throw new AppError('Descrição é obrigatória.', 400);
    if (!valorTotal || valorTotal <= 0) throw new AppError('Valor deve ser maior que zero.', 400);
    if (!['INCOME', 'EXPENSE'].includes(tipoCadastro)) {
      throw new AppError('Tipo de cadastro deve ser INCOME ou EXPENSE.', 400);
    }

    const baseDate = normalizeCalendarDate(dataRegistro);
    const scope = responsavelScope === 'INDIVIDUAL' ? 'INDIVIDUAL' : 'CASA';
    const resolvedRespUserId = scope === 'INDIVIDUAL' ? responsavelUserId || userId : null;

    if (resolvedRespUserId) {
      const member = await this.prisma.user.findUnique({ where: { id: resolvedRespUserId } });
      assertFamilyAccess(member, familyId, 'Responsável não pertence à família.');
    }

    const actor = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { displayName: true, name: true },
    });
    const actorName = actor?.displayName || actor?.name || 'Alguém';

    const includeRelations = {
      responsavelUser: {
        select: { id: true, name: true, displayName: true, avatarColor: true },
      },
      user: {
        select: { id: true, name: true, displayName: true, avatarColor: true },
      },
    };

    if (isParcelado && parcelasTotal > 1) {
      const totalParcelas = Math.round(parcelasTotal);
      const baseParcela = parseFloat((valorTotal / totalParcelas).toFixed(2));
      const somaParcial = parseFloat((baseParcela * (totalParcelas - 1)).toFixed(2));
      const ultimaParcela = parseFloat((valorTotal - somaParcial).toFixed(2));
      const idCompra = crypto.randomUUID();
      const parcelas = [];

      for (let i = 0; i < totalParcelas; i++) {
        const dataParcela = addMonthsPreservingDay(baseDate, i);
        const valorParcela = i === totalParcelas - 1 ? ultimaParcela : baseParcela;
        const parcela = await this.prisma.conta.create({
          data: {
            descricao: `${cleanDesc} (Parcela ${i + 1}/${totalParcelas})`,
            dataRegistro: dataParcela,
            pagamento: i === 0 ? Boolean(pagamento) : false,
            valor: valorParcela,
            categoria: categoria || 'Outros',
            isParcelado: true,
            tipoCadastro,
            parcelaAtual: i + 1,
            parcelasTotal: totalParcelas,
            idCompra,
            competenciaMes: getCompetenciaMes(dataParcela),
            responsavelScope: scope,
            responsavelUserId: resolvedRespUserId,
            userId,
            familyId,
          },
          include: includeRelations,
        });
        parcelas.push(parcela);
      }

      await this.dispatchSideEffects({
        familyId,
        userId,
        actorName,
        tipoCadastro,
        descricao: `${cleanDesc} (${totalParcelas}x)`,
        valorReferencia: valorTotal,
        valorPrimeiraParcela: baseParcela,
        categoria: categoria || 'Outros',
        mes: getCompetenciaMes(baseDate),
      });

      return parcelas;
    }

    const competenciaMes = getCompetenciaMes(baseDate);
    const conta = await this.prisma.conta.create({
      data: {
        descricao: cleanDesc,
        dataRegistro: baseDate,
        pagamento: Boolean(pagamento),
        valor: valorTotal,
        categoria: categoria || 'Outros',
        isParcelado: false,
        tipoCadastro,
        parcelaAtual: null,
        parcelasTotal: null,
        idCompra: null,
        competenciaMes,
        responsavelScope: scope,
        responsavelUserId: resolvedRespUserId,
        userId,
        familyId,
      },
      include: includeRelations,
    });

    await this.dispatchSideEffects({
      familyId,
      userId,
      actorName,
      tipoCadastro,
      descricao: cleanDesc,
      valorReferencia: valorTotal,
      valorPrimeiraParcela: valorTotal,
      categoria: categoria || 'Outros',
      mes: competenciaMes,
    });

    return conta;
  }

  private async dispatchSideEffects(params: {
    familyId: string;
    userId: string;
    actorName: string;
    tipoCadastro: string;
    descricao: string;
    valorReferencia: number;
    valorPrimeiraParcela: number;
    categoria: string;
    mes: string;
  }) {
    try {
      if (this.pushService) {
        const acao = params.tipoCadastro === 'INCOME' ? 'lançou receita' : 'lançou despesa';
        await this.pushService.notifyPartner(params.familyId, params.userId, {
          title: `${params.actorName} ${acao}`,
          body: `${params.descricao} • ${formatBRL(params.valorReferencia)}`,
          url: '/tabs/lancamentos',
          tag: `new-conta-${Date.now()}`,
        });
      }

      if (params.tipoCadastro === 'EXPENSE' && this.pushService) {
        const orcamentoService = new OrcamentoService(this.prisma, this.pushService);
        await orcamentoService.checkThresholdAndNotify(
          params.familyId,
          params.categoria,
          params.mes,
          params.valorPrimeiraParcela
        );
      }
    } catch (err) {
      console.error('Erro em efeitos colaterais de notificação:', err);
    }
  }
}
