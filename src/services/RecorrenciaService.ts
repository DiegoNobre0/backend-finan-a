import { PrismaClient } from '@prisma/client';
import prismaClient from '../prisma';
import { AppError } from '../errors/AppError';
import { assertFamilyAccess } from '../utils/familyAuth';
import {
  getCompetenciaMes,
  makeDateInMonth,
  normalizeCalendarDate,
  parseMonthRange,
} from '../utils/dateUtils';

interface CreateRecorrenciaInput {
  descricao: string;
  valor: number;
  categoria: string;
  tipoCadastro: 'INCOME' | 'EXPENSE';
  diaVencimento: number;
  responsavelScope?: string;
  responsavelUserId?: string | null;
  dataInicio?: Date | string;
  dataFim?: Date | string | null;
  userId: string;
  familyId: string;
}

interface UpdateRecorrenciaInput {
  id: string;
  familyId: string;
  descricao?: string;
  valor?: number;
  categoria?: string;
  tipoCadastro?: 'INCOME' | 'EXPENSE';
  diaVencimento?: number;
  responsavelScope?: string;
  responsavelUserId?: string | null;
  ativa?: boolean;
}

export class RecorrenciaService {
  constructor(private prisma: PrismaClient = prismaClient) {}

  public async list(familyId: string) {
    return this.prisma.recorrencia.findMany({
      where: { familyId },
      include: {
        responsavelUser: {
          select: { id: true, name: true, displayName: true, avatarColor: true },
        },
      },
      orderBy: [{ ativa: 'desc' }, { diaVencimento: 'asc' }],
    });
  }

  public async create(input: CreateRecorrenciaInput) {
    const cleanDesc = input.descricao?.trim();
    if (!cleanDesc) throw new AppError('Descrição é obrigatória.', 400);
    if (!input.valor || input.valor <= 0) throw new AppError('Valor deve ser maior que zero.', 400);
    if (!['INCOME', 'EXPENSE'].includes(input.tipoCadastro)) {
      throw new AppError('Tipo de cadastro inválido.', 400);
    }

    const dia = Math.min(31, Math.max(1, Math.round(input.diaVencimento)));
    const scope = input.responsavelScope === 'INDIVIDUAL' ? 'INDIVIDUAL' : 'CASA';
    let respUserId = scope === 'INDIVIDUAL' ? input.responsavelUserId || input.userId : null;

    if (respUserId) {
      const member = await this.prisma.user.findUnique({ where: { id: respUserId } });
      assertFamilyAccess(member, input.familyId, 'Responsável não encontrado na família.');
    }

    const dataInicio = input.dataInicio
      ? normalizeCalendarDate(input.dataInicio)
      : normalizeCalendarDate(new Date());

    const recorrencia = await this.prisma.recorrencia.create({
      data: {
        descricao: cleanDesc,
        valor: input.valor,
        categoria: input.categoria || 'Contas e serviços',
        tipoCadastro: input.tipoCadastro,
        diaVencimento: dia,
        responsavelScope: scope,
        responsavelUserId: respUserId,
        ativa: true,
        dataInicio,
        dataFim: input.dataFim ? normalizeCalendarDate(input.dataFim) : null,
        userId: input.userId,
        familyId: input.familyId,
      },
      include: {
        responsavelUser: {
          select: { id: true, name: true, displayName: true, avatarColor: true },
        },
      },
    });

    await this.gerarContasDoMes(input.familyId, getCompetenciaMes(dataInicio));
    return recorrencia;
  }

  public async update(input: UpdateRecorrenciaInput) {
    const existing = await this.prisma.recorrencia.findUnique({ where: { id: input.id } });
    assertFamilyAccess(existing, input.familyId, 'Conta fixa não encontrada.');

    const data: Record<string, unknown> = {};
    if (input.descricao !== undefined) data.descricao = input.descricao.trim();
    if (input.valor !== undefined) {
      if (input.valor <= 0) throw new AppError('Valor deve ser positivo.', 400);
      data.valor = input.valor;
    }
    if (input.categoria !== undefined) data.categoria = input.categoria;
    if (input.tipoCadastro !== undefined) data.tipoCadastro = input.tipoCadastro;
    if (input.diaVencimento !== undefined) {
      data.diaVencimento = Math.min(31, Math.max(1, Math.round(input.diaVencimento)));
    }
    if (input.ativa !== undefined) data.ativa = input.ativa;
    if (input.responsavelScope !== undefined) {
      const scope = input.responsavelScope === 'INDIVIDUAL' ? 'INDIVIDUAL' : 'CASA';
      data.responsavelScope = scope;
      data.responsavelUserId = scope === 'INDIVIDUAL' ? input.responsavelUserId ?? null : null;
    }

    return this.prisma.recorrencia.update({
      where: { id: input.id },
      data,
      include: {
        responsavelUser: {
          select: { id: true, name: true, displayName: true, avatarColor: true },
        },
      },
    });
  }

  public async toggle(id: string, familyId: string) {
    const existing = await this.prisma.recorrencia.findUnique({ where: { id } });
    assertFamilyAccess(existing, familyId, 'Conta fixa não encontrada.');

    return this.prisma.recorrencia.update({
      where: { id },
      data: { ativa: !existing!.ativa },
      include: {
        responsavelUser: {
          select: { id: true, name: true, displayName: true, avatarColor: true },
        },
      },
    });
  }

  public async remove(id: string, familyId: string) {
    const existing = await this.prisma.recorrencia.findUnique({ where: { id } });
    assertFamilyAccess(existing, familyId, 'Conta fixa não encontrada.');
    await this.prisma.recorrencia.delete({ where: { id } });
    return { message: 'Conta fixa excluída com sucesso.' };
  }

  public async gerarContasDoMes(familyId: string, mes: string) {
    const { year, monthIndex0, start, end } = parseMonthRange(mes);

    const [recorrenciasAtivas, contasExistentes] = await Promise.all([
      this.prisma.recorrencia.findMany({
        where: { familyId, ativa: true },
      }),
      this.prisma.conta.findMany({
        where: {
          familyId,
          competenciaMes: mes,
          recorrenciaId: { not: null },
        },
        select: { recorrenciaId: true },
      }),
    ]);

    const jaGeradas = new Set(contasExistentes.map((c) => c.recorrenciaId).filter(Boolean));
    const contasCriadas = [];

    for (const rec of recorrenciasAtivas) {
      if (jaGeradas.has(rec.id)) continue;
      if (rec.dataInicio > end) continue;
      if (rec.dataFim && rec.dataFim < start) continue;

      const dataRegistro = makeDateInMonth(year, monthIndex0, rec.diaVencimento);
      const created = await this.prisma.conta.create({
        data: {
          descricao: rec.descricao,
          dataRegistro,
          pagamento: false,
          valor: rec.valor,
          categoria: rec.categoria,
          tipoCadastro: rec.tipoCadastro,
          isParcelado: false,
          parcelaAtual: null,
          parcelasTotal: null,
          idCompra: null,
          recorrenciaId: rec.id,
          competenciaMes: mes,
          responsavelScope: rec.responsavelScope,
          responsavelUserId: rec.responsavelUserId,
          userId: rec.userId,
          familyId,
        },
      });
      contasCriadas.push(created);
    }

    return {
      mes,
      createdCount: contasCriadas.length,
      contasCriadas,
    };
  }
}
