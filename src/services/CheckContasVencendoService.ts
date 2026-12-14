import { PrismaClient } from '@prisma/client';
import { addDays, endOfDay, startOfDay } from 'date-fns';
import prismaClient from '../prisma';
import { PushNotificationService } from './PushNotificationService';
import { formatBRL } from '../utils/familyAuth';

export class CheckContasVencendoService {
  constructor(
    private prisma: PrismaClient = prismaClient,
    private pushService: PushNotificationService = new PushNotificationService(prismaClient)
  ) {}

  public async execute(referenceDate: Date = new Date()) {
    const hojeInicio = startOfDay(referenceDate);
    const dataLimite = endOfDay(addDays(hojeInicio, 3));

    const contasPendentes = await this.prisma.conta.findMany({
      where: {
        pagamento: false,
        tipoCadastro: 'EXPENSE',
        dataRegistro: { lte: dataLimite },
      },
      orderBy: { dataRegistro: 'asc' },
    });

    if (contasPendentes.length === 0) {
      return { familiesNotified: 0, totalSent: 0 };
    }

    const porFamilia = new Map<string, typeof contasPendentes>();
    for (const conta of contasPendentes) {
      const list = porFamilia.get(conta.familyId) ?? [];
      list.push(conta);
      porFamilia.set(conta.familyId, list);
    }

    let familiesNotified = 0;
    let totalSent = 0;

    for (const [familyId, contas] of porFamilia.entries()) {
      const vencidas = contas.filter((c) => c.dataRegistro < hojeInicio);
      const aVencer = contas.filter((c) => c.dataRegistro >= hojeInicio);
      const totalValor = contas.reduce((sum, c) => sum + c.valor, 0);

      let title = 'Contas da casa a vencer';
      if (vencidas.length > 0 && aVencer.length > 0) {
        title = `${vencidas.length} vencida(s) e ${aVencer.length} a vencer`;
      } else if (vencidas.length > 0) {
        title = `${vencidas.length} conta(s) vencida(s) em aberto`;
      } else {
        title = `${aVencer.length} conta(s) vencendo nos próximos dias`;
      }

      const primeira = contas[0];
      const body =
        contas.length === 1
          ? `${primeira.descricao} • ${formatBRL(primeira.valor)}`
          : `Total: ${formatBRL(totalValor)} (incl. ${primeira.descricao})`;

      const res = await this.pushService.notifyFamily(familyId, {
        title,
        body,
        url: '/tabs/lancamentos?status=pendente',
        tag: `cron-vencimentos-${familyId}`,
      });

      if (res.sent > 0) {
        familiesNotified += 1;
        totalSent += res.sent;
      }
    }

    return { familiesNotified, totalSent };
  }
}
