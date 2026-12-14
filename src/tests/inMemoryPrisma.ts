import crypto from 'node:crypto';
import { PrismaClient } from '@prisma/client';

function oid(): string {
  return crypto.randomBytes(12).toString('hex');
}

export function createInMemoryPrisma(): PrismaClient {
  const families: any[] = [];
  const users: any[] = [];
  const contas: any[] = [];
  const recorrencias: any[] = [];
  const orcamentos: any[] = [];
  const tarefas: any[] = [];
  const pushSubscriptions: any[] = [];

  const matchesWhere = (row: any, where: any = {}): boolean => {
    for (const [key, val] of Object.entries(where)) {
      if (key === 'OR' && Array.isArray(val)) {
        if (!val.some((subWhere) => matchesWhere(row, subWhere))) return false;
        continue;
      }
      if (val && typeof val === 'object' && !(val instanceof Date)) {
        const filterObj = val as Record<string, any>;
        if ('not' in filterObj) {
          if (
            filterObj.not === null
              ? row[key] === null || row[key] === undefined
              : row[key] === filterObj.not
          ) {
            return false;
          }
        }
        if ('in' in filterObj && Array.isArray(filterObj.in)) {
          if (!filterObj.in.includes(row[key])) return false;
        }
        if ('gte' in filterObj && row[key] < filterObj.gte) return false;
        if ('lte' in filterObj && row[key] > filterObj.lte) return false;
        continue;
      }
      if (row[key] !== val) return false;
    }
    return true;
  };

  const applySelect = (row: any, select?: any): any => {
    if (!row || !select) return row ? { ...row } : null;
    const out: any = {};
    for (const [key, spec] of Object.entries(select)) {
      if (!spec) continue;
      if (key === 'family' && typeof spec === 'object') {
        const fam = families.find((f) => f.id === row.familyId) ?? null;
        out.family = fam ? applySelect(fam, (spec as any).select) : null;
      } else if (key === 'members' && typeof spec === 'object') {
        const members = users.filter((u) => u.familyId === row.id);
        out.members = members.map((m) => applySelect(m, (spec as any).select));
      } else {
        out[key] = row[key];
      }
    }
    return out;
  };

  const hydrateUserRef = (userId: string | null | undefined, spec?: any) => {
    if (!userId) return null;
    const u = users.find((x) => x.id === userId) ?? null;
    return u ? applySelect(u, spec?.select) : null;
  };

  const prismaMock = {
    family: {
      findUnique: async ({ where, include }: any) => {
        const fam = families.find((f) => matchesWhere(f, where)) ?? null;
        if (!fam) return null;
        const copy = { ...fam };
        if (include?.members) {
          copy.members = users
            .filter((u) => u.familyId === fam.id)
            .map((m) => applySelect(m, include.members.select));
        }
        return copy;
      },
      create: async ({ data }: any) => {
        const row = { id: oid(), createdAt: new Date(), ...data };
        families.push(row);
        return { ...row };
      },
      update: async ({ where, data, include, select }: any) => {
        const fam = families.find((f) => matchesWhere(f, where));
        Object.assign(fam, data);
        if (select) return applySelect(fam, select);
        const copy = { ...fam };
        if (include?.members) {
          copy.members = users
            .filter((u) => u.familyId === fam.id)
            .map((m) => applySelect(m, include.members.select));
        }
        return copy;
      },
      delete: async ({ where }: any) => {
        const idx = families.findIndex((f) => matchesWhere(f, where));
        if (idx >= 0) families.splice(idx, 1);
      },
    },
    user: {
      findUnique: async ({ where, select }: any) => {
        const u = users.find((x) => matchesWhere(x, where)) ?? null;
        return applySelect(u, select);
      },
      findFirst: async ({ where, select }: any) => {
        const u = users.find((x) => matchesWhere(x, where)) ?? null;
        return applySelect(u, select);
      },
      findMany: async ({ where, select }: any) => {
        return users.filter((x) => matchesWhere(x, where)).map((x) => applySelect(x, select));
      },
      create: async ({ data, select }: any) => {
        const row = {
          id: oid(),
          avatarColor: '#0F172A',
          familyRole: 'OWNER',
          notifyPartnerActivity: true,
          createdAt: new Date(),
          ...data,
        };
        users.push(row);
        return applySelect(row, select);
      },
      update: async ({ where, data, select }: any) => {
        const u = users.find((x) => matchesWhere(x, where));
        Object.assign(u, data);
        return applySelect(u, select);
      },
    },
    conta: {
      findUnique: async ({ where, select }: any) => {
        const c = contas.find((x) => matchesWhere(x, where)) ?? null;
        return select ? applySelect(c, select) : c ? { ...c } : null;
      },
      findMany: async ({ where, include, select, orderBy }: any) => {
        const filtered = contas.filter((x) => matchesWhere(x, where));
        if (Array.isArray(orderBy) || orderBy?.dataRegistro) {
          const dir = Array.isArray(orderBy)
            ? orderBy[0]?.dataRegistro
            : orderBy?.dataRegistro;
          filtered.sort((a, b) =>
            dir === 'asc'
              ? new Date(a.dataRegistro).getTime() - new Date(b.dataRegistro).getTime()
              : new Date(b.dataRegistro).getTime() - new Date(a.dataRegistro).getTime()
          );
        }
        return filtered.map((x) => {
          if (select) return applySelect(x, select);
          const copy = { ...x };
          if (include?.responsavelUser) {
            copy.responsavelUser = hydrateUserRef(x.responsavelUserId, include.responsavelUser);
          }
          if (include?.user) {
            copy.user = hydrateUserRef(x.userId, include.user);
          }
          return copy;
        });
      },
      create: async ({ data, include }: any) => {
        const row = { id: oid(), createdAt: new Date(), ...data };
        contas.push(row);
        const copy = { ...row };
        if (include?.responsavelUser) {
          copy.responsavelUser = hydrateUserRef(row.responsavelUserId, include.responsavelUser);
        }
        if (include?.user) {
          copy.user = hydrateUserRef(row.userId, include.user);
        }
        return copy;
      },
      update: async ({ where, data, include }: any) => {
        const c = contas.find((x) => matchesWhere(x, where));
        Object.assign(c, data);
        const copy = { ...c };
        if (include?.responsavelUser) {
          copy.responsavelUser = hydrateUserRef(c.responsavelUserId, include.responsavelUser);
        }
        if (include?.user) {
          copy.user = hydrateUserRef(c.userId, include.user);
        }
        return copy;
      },
      delete: async ({ where }: any) => {
        const idx = contas.findIndex((x) => matchesWhere(x, where));
        if (idx >= 0) contas.splice(idx, 1);
      },
      deleteMany: async ({ where }: any) => {
        let count = 0;
        for (let i = contas.length - 1; i >= 0; i--) {
          if (matchesWhere(contas[i], where)) {
            contas.splice(i, 1);
            count++;
          }
        }
        return { count };
      },
    },
    recorrencia: {
      findUnique: async ({ where }: any) => {
        const r = recorrencias.find((x) => matchesWhere(x, where)) ?? null;
        return r ? { ...r } : null;
      },
      findMany: async ({ where, include }: any) => {
        return recorrencias
          .filter((x) => matchesWhere(x, where))
          .map((x) => {
            const copy = { ...x };
            if (include?.responsavelUser) {
              copy.responsavelUser = hydrateUserRef(x.responsavelUserId, include.responsavelUser);
            }
            return copy;
          });
      },
      create: async ({ data, include }: any) => {
        const row = { id: oid(), createdAt: new Date(), ...data };
        recorrencias.push(row);
        const copy = { ...row };
        if (include?.responsavelUser) {
          copy.responsavelUser = hydrateUserRef(row.responsavelUserId, include.responsavelUser);
        }
        return copy;
      },
      update: async ({ where, data, include }: any) => {
        const r = recorrencias.find((x) => matchesWhere(x, where));
        Object.assign(r, data);
        const copy = { ...r };
        if (include?.responsavelUser) {
          copy.responsavelUser = hydrateUserRef(r.responsavelUserId, include.responsavelUser);
        }
        return copy;
      },
      delete: async ({ where }: any) => {
        const idx = recorrencias.findIndex((x) => matchesWhere(x, where));
        if (idx >= 0) recorrencias.splice(idx, 1);
      },
    },
    orcamento: {
      findUnique: async ({ where }: any) => {
        const o = orcamentos.find((x) => matchesWhere(x, where)) ?? null;
        return o ? { ...o } : null;
      },
      findMany: async ({ where }: any) => {
        return orcamentos.filter((x) => matchesWhere(x, where)).map((x) => ({ ...x }));
      },
      upsert: async ({ where, create, update }: any) => {
        const key = where.familyId_categoria_mesReferencia;
        const existing = orcamentos.find(
          (x) =>
            x.familyId === key.familyId &&
            x.categoria === key.categoria &&
            x.mesReferencia === key.mesReferencia
        );
        if (existing) {
          Object.assign(existing, update, { updatedAt: new Date() });
          return { ...existing };
        }
        const row = { id: oid(), createdAt: new Date(), updatedAt: new Date(), ...create };
        orcamentos.push(row);
        return { ...row };
      },
      delete: async ({ where }: any) => {
        const idx = orcamentos.findIndex((x) => matchesWhere(x, where));
        if (idx >= 0) orcamentos.splice(idx, 1);
      },
    },
    tarefa: {
      findUnique: async ({ where }: any) => {
        const t = tarefas.find((x) => matchesWhere(x, where)) ?? null;
        return t ? { ...t } : null;
      },
      findMany: async ({ where, include }: any) => {
        return tarefas
          .filter((x) => matchesWhere(x, where))
          .map((x) => {
            const copy = { ...x };
            if (include?.assignedTo)
              copy.assignedTo = hydrateUserRef(x.assignedToUserId, include.assignedTo);
            if (include?.user) copy.user = hydrateUserRef(x.userId, include.user);
            return copy;
          });
      },
      create: async ({ data, include }: any) => {
        const row = { id: oid(), createdAt: new Date(), ...data };
        tarefas.push(row);
        const copy = { ...row };
        if (include?.assignedTo)
          copy.assignedTo = hydrateUserRef(row.assignedToUserId, include.assignedTo);
        if (include?.user) copy.user = hydrateUserRef(row.userId, include.user);
        return copy;
      },
      update: async ({ where, data, include }: any) => {
        const t = tarefas.find((x) => matchesWhere(x, where));
        Object.assign(t, data);
        const copy = { ...t };
        if (include?.assignedTo)
          copy.assignedTo = hydrateUserRef(t.assignedToUserId, include.assignedTo);
        if (include?.user) copy.user = hydrateUserRef(t.userId, include.user);
        return copy;
      },
      delete: async ({ where }: any) => {
        const idx = tarefas.findIndex((x) => matchesWhere(x, where));
        if (idx >= 0) tarefas.splice(idx, 1);
      },
    },
    pushSubscription: {
      findUnique: async ({ where }: any) => {
        const p = pushSubscriptions.find((x) => matchesWhere(x, where)) ?? null;
        return p ? { ...p } : null;
      },
      findMany: async ({ where }: any) => {
        return pushSubscriptions.filter((x) => matchesWhere(x, where)).map((x) => ({ ...x }));
      },
      upsert: async ({ where, create, update }: any) => {
        const existing = pushSubscriptions.find((x) => x.endpoint === where.endpoint);
        if (existing) {
          Object.assign(existing, update, { updatedAt: new Date() });
          return { ...existing };
        }
        const row = { id: oid(), createdAt: new Date(), updatedAt: new Date(), ...create };
        pushSubscriptions.push(row);
        return { ...row };
      },
      delete: async ({ where }: any) => {
        const idx = pushSubscriptions.findIndex((x) => matchesWhere(x, where));
        if (idx >= 0) pushSubscriptions.splice(idx, 1);
      },
    },
  };

  return prismaMock as unknown as PrismaClient;
}
