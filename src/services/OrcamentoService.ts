import { PrismaClient } from '@prisma/client';
import prismaClient from '../prisma';
import { AppError } from '../errors/AppError';
import { assertFamilyAccess, formatBRL } from '../utils/familyAuth';
import { getCompetenciaMes, parseMonthRange } from '../utils/dateUtils';
import { PushNotificationService } from './PushNotificationService';

export interface OrcamentoResumo {
  id: string;
  categoria: string;
  valorLimite: number;
  mesReferencia: string;
  alertaPercentual: number;
  gastoTotal: number;
  gastoPago: number;
  gastoPendente: number;
  percentual: number;
  status: 'OK' | 'WARNING' | 'EXCEEDED';
}

export class OrcamentoService {
  constructor(
    private prisma: PrismaClient = prismaClient,
    private pushService?: PushNotificationService
  ) {}

  public async listByMonth(familyId: string, mes?: string): Promise<OrcamentoResumo[]> {
    const targetMes = mes || getCompetenciaMes(new Date());
    const { start, end } = parseMonthRange(targetMes);

    const [orcamentos, despesas] = await Promise.all([
      this.prisma.orcamento.findMany({
        where: {
          familyId,
          mesReferencia: { in: ['DEFAULT', targetMes] },
        },
        orderBy: { categoria: 'asc' },
      }),
      this.prisma.conta.findMany({
        where: {
          familyId,
          tipoCadastro: 'EXPENSE',
          dataRegistro: { gte: start, lte: end },
        },
        select: { categoria: true, valor: true, pagamento: true },
      }),
    ]);

    const mergedLimits = new Map<string, (typeof orcamentos)[number]>();
    for (const item of orcamentos) {
      const existing = mergedLimits.get(item.categoria);
      if (!existing || item.mesReferencia === targetMes) {
        mergedLimits.set(item.categoria, item);
      }
    }

    const totalsByCategory = new Map<string, { pago: number; pendente: number }>();
    for (const despesa of despesas) {
      const cat = despesa.categoria || 'Outros';
      const acc = totalsByCategory.get(cat) ?? { pago: 0, pendente: 0 };
      if (despesa.pagamento) {
        acc.pago += despesa.valor;
      } else {
        acc.pendente += despesa.valor;
      }
      totalsByCategory.set(cat, acc);
    }

    return Array.from(mergedLimits.values()).map((orc) => {
      const gasto = totalsByCategory.get(orc.categoria) ?? { pago: 0, pendente: 0 };
      const gastoTotal = parseFloat((gasto.pago + gasto.pendente).toFixed(2));
      const percentual = orc.valorLimite > 0 ? parseFloat(((gastoTotal / orc.valorLimite) * 100).toFixed(1)) : 0;
      let status: 'OK' | 'WARNING' | 'EXCEEDED' = 'OK';
      if (percentual >= 100) {
        status = 'EXCEEDED';
      } else if (percentual >= orc.alertaPercentual) {
        status = 'WARNING';
      }

      return {
        id: orc.id,
        categoria: orc.categoria,
        valorLimite: orc.valorLimite,
        mesReferencia: orc.mesReferencia,
        alertaPercentual: orc.alertaPercentual,
        gastoTotal,
        gastoPago: parseFloat(gasto.pago.toFixed(2)),
        gastoPendente: parseFloat(gasto.pendente.toFixed(2)),
        percentual,
        status,
      };
    });
  }

  public async upsert({
    familyId,
    categoria,
    valorLimite,
    mesReferencia = 'DEFAULT',
    alertaPercentual = 80,
  }: {
    familyId: string;
    categoria: string;
    valorLimite: number;
    mesReferencia?: string;
    alertaPercentual?: number;
  }) {
    const cleanCategory = categoria?.trim();
    if (!cleanCategory) {
      throw new AppError('Categoria é obrigatória.', 400);
    }
    if (!valorLimite || valorLimite <= 0) {
      throw new AppError('Valor limite deve ser maior que zero.', 400);
    }
    if (mesReferencia !== 'DEFAULT') {
      parseMonthRange(mesReferencia);
    }

    return this.prisma.orcamento.upsert({
      where: {
        familyId_categoria_mesReferencia: {
          familyId,
          categoria: cleanCategory,
          mesReferencia,
        },
      },
      create: {
        familyId,
        categoria: cleanCategory,
        valorLimite,
        mesReferencia,
        alertaPercentual: Math.min(100, Math.max(10, alertaPercentual)),
      },
      update: {
        valorLimite,
        alertaPercentual: Math.min(100, Math.max(10, alertaPercentual)),
      },
    });
  }

  public async remove(id: string, familyId: string) {
    const orcamento = await this.prisma.orcamento.findUnique({ where: { id } });
    assertFamilyAccess(orcamento, familyId, 'Orçamento não encontrado.');
    await this.prisma.orcamento.delete({ where: { id } });
    return { message: 'Orçamento removido com sucesso.' };
  }

  public async checkThresholdAndNotify(
    familyId: string,
    categoria: string,
    mes: string,
    previousAmount = 0
  ) {
    if (!this.pushService) return;

    const list = await this.listByMonth(familyId, mes);
    const budget = list.find((b) => b.categoria === categoria);
    if (!budget || budget.valorLimite <= 0) return;

    const prevPercent = ((budget.gastoTotal - previousAmount) / budget.valorLimite) * 100;
    const currPercent = budget.percentual;

    if (currPercent >= 100 && prevPercent < 100) {
      await this.pushService.notifyFamily(familyId, {
        title: `Orçamento estourado: ${categoria}`,
        body: `Os gastos em ${categoria} chegaram a ${formatBRL(budget.gastoTotal)} (meta de ${formatBRL(budget.valorLimite)}).`,
        url: '/tabs/planejamento',
        tag: `budget-100-${categoria}-${mes}`,
      });
    } else if (currPercent >= budget.alertaPercentual && prevPercent < budget.alertaPercentual) {
      await this.pushService.notifyFamily(familyId, {
        title: `Alerta de orçamento: ${categoria}`,
        body: `Vocês já usaram ${currPercent}% da meta de ${categoria} (${formatBRL(budget.gastoTotal)} de ${formatBRL(budget.valorLimite)}).`,
        url: '/tabs/planejamento',
        tag: `budget-warn-${categoria}-${mes}`,
      });
    }
  }
}
