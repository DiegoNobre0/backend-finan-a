import { PrismaClient } from '@prisma/client';
import prismaClient from '../prisma';
import { daysInMonth, normalizeCalendarDate } from '../utils/dateUtils';

interface GetSaldoEvolucaoRequest {
  familyId: string;
  startDate?: string;
  endDate?: string;
  responsavelScope?: string;
  responsavelUserId?: string;
}

interface SaldoPonto {
  data: string;
  saldo: number;
}

function toUtcDateKey(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function listUtcDays(startKey: string, endKey: string): string[] {
  const [sy, sm, sd] = startKey.split('-').map(Number);
  const [ey, em, ed] = endKey.split('-').map(Number);
  const cursor = new Date(Date.UTC(sy, sm - 1, sd, 12, 0, 0));
  const end = new Date(Date.UTC(ey, em - 1, ed, 12, 0, 0));
  const keys: string[] = [];

  while (cursor <= end) {
    keys.push(toUtcDateKey(cursor));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return keys;
}

export class GetSaldoEvolucaoService {
  constructor(private prisma: PrismaClient = prismaClient) {}

  public async execute({
    familyId,
    startDate,
    endDate,
    responsavelScope,
    responsavelUserId,
  }: GetSaldoEvolucaoRequest): Promise<SaldoPonto[]> {
    const now = new Date();
    const defaultStart = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 0, 0, 0, 0)
    );
    const defaultEnd = new Date(
      Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth(),
        daysInMonth(now.getUTCFullYear(), now.getUTCMonth()),
        23,
        59,
        59,
        999
      )
    );

    const startNorm = startDate ? normalizeCalendarDate(startDate) : defaultStart;
    const endNorm = endDate ? normalizeCalendarDate(endDate) : defaultEnd;

    const startKey = toUtcDateKey(startNorm);
    const endKey = toUtcDateKey(endNorm);

    const dataFimQuery = new Date(
      Date.UTC(endNorm.getUTCFullYear(), endNorm.getUTCMonth(), endNorm.getUTCDate(), 23, 59, 59, 999)
    );

    const where: Record<string, unknown> = {
      familyId,
      pagamento: true,
      dataRegistro: { lte: dataFimQuery },
    };
    if (responsavelScope === 'CASA') {
      where.responsavelScope = 'CASA';
    } else if (responsavelUserId) {
      where.responsavelScope = 'INDIVIDUAL';
      where.responsavelUserId = responsavelUserId;
    }

    const contasPagas = await this.prisma.conta.findMany({
      where,
      orderBy: { dataRegistro: 'asc' },
      select: {
        valor: true,
        tipoCadastro: true,
        dataRegistro: true,
      },
    });

    let saldoAtual = 0;
    const deltaPorDia = new Map<string, number>();

    for (const conta of contasPagas) {
      const key = toUtcDateKey(new Date(conta.dataRegistro));
      const delta = conta.tipoCadastro === 'INCOME' ? conta.valor : -conta.valor;
      if (key < startKey) {
        saldoAtual += delta;
      } else if (key <= endKey) {
        deltaPorDia.set(key, (deltaPorDia.get(key) ?? 0) + delta);
      }
    }

    const dias = listUtcDays(startKey, endKey);
    return dias.map((key) => {
      saldoAtual += deltaPorDia.get(key) ?? 0;
      return {
        data: key,
        saldo: parseFloat(saldoAtual.toFixed(2)),
      };
    });
  }
}
