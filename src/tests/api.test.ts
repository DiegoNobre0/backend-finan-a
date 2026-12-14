import test from 'node:test';
import assert from 'node:assert/strict';
import { buildApp } from '../server';
import { WebPushSender } from '../services/PushNotificationService';
import { createInMemoryPrisma } from './inMemoryPrisma';

test('Family couple flow, isolation, day-preserving installments, recurring bills, budgets & Web Push', async () => {
  const sentPushes: Array<{ endpoint: string; payload: any }> = [];
  const webPushSender: WebPushSender = {
    sendNotification: async (sub, payload) => {
      sentPushes.push({ endpoint: sub.endpoint, payload: JSON.parse(payload) });
    },
  };

  const prisma = createInMemoryPrisma();
  const app = await buildApp({
    prisma,
    webPushSender,
    jwtSecret: 'test-secret',
    logger: false,
  });

  const regDiego = await app.inject({
    method: 'POST',
    url: '/users',
    payload: {
      name: 'diego',
      displayName: 'Diego',
      email: 'diego@nobre.app',
      password: 'password123',
      familyName: 'Família Nobre',
    },
  });
  assert.equal(regDiego.statusCode, 201);
  const diegoUser = regDiego.json();
  const inviteCode = diegoUser.family.inviteCode;
  assert.ok(inviteCode.startsWith('FAM-'));

  const regEsposa = await app.inject({
    method: 'POST',
    url: '/users',
    payload: {
      name: 'esposa',
      displayName: 'Maria',
      email: 'maria@nobre.app',
      password: 'password123',
      inviteCode,
    },
  });
  assert.equal(regEsposa.statusCode, 201);
  const esposaUser = regEsposa.json();
  assert.equal(esposaUser.familyId, diegoUser.familyId);
  assert.equal(esposaUser.familyRole, 'MEMBER');

  const regOutsider = await app.inject({
    method: 'POST',
    url: '/users',
    payload: {
      name: 'outsider',
      email: 'out@other.app',
      password: 'password123',
      familyName: 'Outra',
    },
  });
  assert.equal(regOutsider.statusCode, 201);

  const loginDiego = await app.inject({
    method: 'POST',
    url: '/login',
    payload: { identifier: 'diego@nobre.app', password: 'password123' },
  });
  assert.equal(loginDiego.statusCode, 200);
  const diegoToken = loginDiego.json().token;

  const loginEsposa = await app.inject({
    method: 'POST',
    url: '/login',
    payload: { name: 'esposa', password: 'password123' },
  });
  assert.equal(loginEsposa.statusCode, 200);
  const esposaToken = loginEsposa.json().token;

  const loginOutsider = await app.inject({
    method: 'POST',
    url: '/login',
    payload: { name: 'outsider', password: 'password123' },
  });
  const outsiderToken = loginOutsider.json().token;

  const subRes = await app.inject({
    method: 'POST',
    url: '/push/subscribe',
    headers: { authorization: `Bearer ${esposaToken}` },
    payload: {
      endpoint: 'https://web.push.apple.com/iphone-maria',
      keys: { p256dh: 'key-p256dh', auth: 'key-auth' },
      deviceLabel: 'iPhone Maria',
    },
  });
  assert.equal(subRes.statusCode, 201);

  const budgetRes = await app.inject({
    method: 'PUT',
    url: '/orcamentos',
    headers: { authorization: `Bearer ${diegoToken}` },
    payload: { categoria: 'Alimentação', valorLimite: 500, alertaPercentual: 80 },
  });
  assert.equal(budgetRes.statusCode, 200);

  const instRes = await app.inject({
    method: 'POST',
    url: '/conta',
    headers: { authorization: `Bearer ${diegoToken}` },
    payload: {
      descricao: 'Compra Mercado',
      dataRegistro: '2025-01-31',
      pagamento: true,
      valorTotal: 100,
      categoria: 'Alimentação',
      tipoCadastro: 'EXPENSE',
      isParcelado: true,
      parcelasTotal: 3,
      responsavelScope: 'CASA',
    },
  });
  assert.equal(instRes.statusCode, 201);
  const parcelas = instRes.json();
  assert.equal(parcelas.length, 3);
  assert.equal(parcelas[0].dataRegistro.slice(0, 10), '2025-01-31');
  assert.equal(parcelas[1].dataRegistro.slice(0, 10), '2025-02-28');
  assert.equal(parcelas[2].dataRegistro.slice(0, 10), '2025-03-31');
  assert.equal(parcelas[0].valor + parcelas[1].valor + parcelas[2].valor, 100);
  assert.ok(
    sentPushes.some(
      (p) => p.endpoint.includes('iphone-maria') && p.payload.notification.title.includes('Diego')
    )
  );

  sentPushes.length = 0;
  const expRes = await app.inject({
    method: 'POST',
    url: '/conta',
    headers: { authorization: `Bearer ${diegoToken}` },
    payload: {
      descricao: 'Supermercado Mensal',
      dataRegistro: '2025-01-15',
      pagamento: true,
      valorTotal: 390,
      categoria: 'Alimentação',
      tipoCadastro: 'EXPENSE',
      isParcelado: false,
      responsavelScope: 'CASA',
    },
  });
  assert.equal(expRes.statusCode, 201);
  assert.ok(sentPushes.some((p) => p.payload.notification.title.includes('Alerta de orçamento')));

  const budgetList = await app.inject({
    method: 'GET',
    url: '/orcamentos?mes=2025-01',
    headers: { authorization: `Bearer ${esposaToken}` },
  });
  assert.equal(budgetList.statusCode, 200);
  const alimentacao = budgetList.json().find((b: any) => b.categoria === 'Alimentação');
  assert.equal(alimentacao.status, 'WARNING');

  const listEsposa = await app.inject({
    method: 'GET',
    url: '/contas',
    headers: { authorization: `Bearer ${esposaToken}` },
  });
  assert.equal(listEsposa.statusCode, 200);
  assert.equal(listEsposa.json().length, 4);

  const editOutsider = await app.inject({
    method: 'PUT',
    url: `/conta/${parcelas[0].id}`,
    headers: { authorization: `Bearer ${outsiderToken}` },
    payload: { descricao: 'Hack' },
  });
  assert.equal(editOutsider.statusCode, 403);

  const recRes = await app.inject({
    method: 'POST',
    url: '/recorrencias',
    headers: { authorization: `Bearer ${esposaToken}` },
    payload: {
      descricao: 'Internet Fibra',
      valor: 120,
      categoria: 'Contas e serviços',
      tipoCadastro: 'EXPENSE',
      diaVencimento: 31,
      dataInicio: '2025-02-01',
    },
  });
  assert.equal(recRes.statusCode, 201);

  const genFirst = await app.inject({
    method: 'POST',
    url: '/recorrencias/gerar-mes',
    headers: { authorization: `Bearer ${diegoToken}` },
    payload: { mes: '2025-02' },
  });
  assert.equal(genFirst.statusCode, 200);
  assert.equal(genFirst.json().createdCount, 0);

  const genMarch1 = await app.inject({
    method: 'POST',
    url: '/recorrencias/gerar-mes',
    headers: { authorization: `Bearer ${diegoToken}` },
    payload: { mes: '2025-03' },
  });
  assert.equal(genMarch1.json().createdCount, 1);

  const genMarch2 = await app.inject({
    method: 'POST',
    url: '/recorrencias/gerar-mes',
    headers: { authorization: `Bearer ${diegoToken}` },
    payload: { mes: '2025-03' },
  });
  assert.equal(genMarch2.json().createdCount, 0);

  sentPushes.length = 0;
  const cronRes = await app.inject({
    method: 'GET',
    url: '/api/cron/check-contas',
  });
  assert.equal(cronRes.statusCode, 200);
  assert.equal(cronRes.json().familiesNotified, 1);
  assert.ok(sentPushes.some((p) => p.endpoint.includes('iphone-maria')));

  await app.close();
});
