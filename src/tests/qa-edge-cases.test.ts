import test from 'node:test';
import assert from 'node:assert/strict';
import { buildApp } from '../server';
import { WebPushSender } from '../services/PushNotificationService';
import { RecoveryEmailInput } from '../services/PasswordRecoveryEmailService';
import { createInMemoryPrisma } from './inMemoryPrisma';

test('QA Edge Cases: Auth security, cross-family isolation, leap-year installments, budgets, recurring & stale push cleanup', async () => {
  const sentPushes: Array<{ endpoint: string; payload: any }> = [];
  const webPushSender: WebPushSender = {
    sendNotification: async (sub, payload) => {
      if (sub.endpoint.includes('expired-410')) {
        const err: any = new Error('Gone');
        err.statusCode = 410;
        throw err;
      }
      sentPushes.push({ endpoint: sub.endpoint, payload: JSON.parse(payload) });
    },
  };

  const sentRecoveryEmails: RecoveryEmailInput[] = [];
  const prisma = createInMemoryPrisma();
  const app = await buildApp({
    prisma,
    webPushSender,
    recoveryEmailSender: {
      sendRecoveryEmail: async (input) => {
        sentRecoveryEmails.push(input);
        return { delivered: true };
      },
    },
    jwtSecret: 'qa-secret',
    logger: false,
  });

  // 1. Auth validation edge cases
  const shortPwd = await app.inject({
    method: 'POST',
    url: '/users',
    payload: { name: 'a', email: 'a@a.com', password: '123' },
  });
  assert.equal(shortPwd.statusCode, 400);

  const badInvite = await app.inject({
    method: 'POST',
    url: '/users',
    payload: { name: 'a', email: 'a@a.com', password: 'password123', inviteCode: 'FAM-NOPE' },
  });
  assert.equal(badInvite.statusCode, 404);

  const unauthContas = await app.inject({ method: 'GET', url: '/contas' });
  assert.equal(unauthContas.statusCode, 401);

  const badJwt = await app.inject({
    method: 'GET',
    url: '/contas',
    headers: { authorization: 'Bearer invalid.jwt.token' },
  });
  assert.equal(badJwt.statusCode, 401);

  // Create Family A (Diego + Maria) and Family B (Intruso)
  const regDiego = await app.inject({
    method: 'POST',
    url: '/users',
    payload: { name: 'diego', displayName: 'Diego', email: 'Diego@Nobre.com', password: 'password123', familyName: 'Nobre' },
  });
  assert.equal(regDiego.statusCode, 201);
  const inviteA = regDiego.json().family.inviteCode;

  // Duplicate email (case-insensitive) & duplicate username -> 409
  const dupEmail = await app.inject({
    method: 'POST',
    url: '/users',
    payload: { name: 'other', email: 'diego@nobre.com', password: 'password123' },
  });
  assert.equal(dupEmail.statusCode, 409);

  const dupName = await app.inject({
    method: 'POST',
    url: '/users',
    payload: { name: 'diego', email: 'other@nobre.com', password: 'password123' },
  });
  assert.equal(dupName.statusCode, 409);

  await app.inject({
    method: 'POST',
    url: '/users',
    payload: { name: 'maria', displayName: 'Maria', email: 'maria@nobre.com', password: 'password123', inviteCode: inviteA },
  });

  await app.inject({
    method: 'POST',
    url: '/users',
    payload: { name: 'intruso', email: 'intruso@other.com', password: 'password123', familyName: 'Other' },
  });

  // Wrong password -> 401
  const badLogin = await app.inject({
    method: 'POST',
    url: '/login',
    payload: { identifier: 'diego', password: 'wrongpassword' },
  });
  assert.equal(badLogin.statusCode, 401);

  const tokDiego = (await app.inject({ method: 'POST', url: '/login', payload: { identifier: 'diego', password: 'password123' } })).json().token;
  const tokMaria = (await app.inject({ method: 'POST', url: '/login', payload: { identifier: 'maria', password: 'password123' } })).json().token;
  const tokIntruso = (await app.inject({ method: 'POST', url: '/login', payload: { identifier: 'intruso', password: 'password123' } })).json().token;

  // Token refresh works
  const refreshRes = await app.inject({
    method: 'POST',
    url: '/auth/refresh',
    headers: { authorization: `Bearer ${tokDiego}` },
  });
  assert.equal(refreshRes.statusCode, 200);
  assert.ok(refreshRes.json().token);

  // 2. Validation on Conta creation
  const zeroVal = await app.inject({
    method: 'POST',
    url: '/conta',
    headers: { authorization: `Bearer ${tokDiego}` },
    payload: {
      descricao: 'Teste',
      dataRegistro: '2024-01-31',
      pagamento: true,
      valorTotal: 0,
      categoria: 'Outros',
      tipoCadastro: 'EXPENSE',
      isParcelado: false,
    },
  });
  assert.equal(zeroVal.statusCode, 400);

  // 3. Leap-year clamping & payment preservation on 1st installment
  const leapInst = await app.inject({
    method: 'POST',
    url: '/conta',
    headers: { authorization: `Bearer ${tokDiego}` },
    payload: {
      descricao: 'Notebook',
      dataRegistro: '2024-01-31',
      pagamento: true,
      valorTotal: 10,
      categoria: 'Outros',
      tipoCadastro: 'EXPENSE',
      isParcelado: true,
      parcelasTotal: 3,
      responsavelScope: 'CASA',
    },
  });
  assert.equal(leapInst.statusCode, 201);
  const parcelas = leapInst.json();
  assert.equal(parcelas[0].dataRegistro.slice(0, 10), '2024-01-31');
  assert.equal(parcelas[1].dataRegistro.slice(0, 10), '2024-02-29'); // leap year!
  assert.equal(parcelas[2].dataRegistro.slice(0, 10), '2024-03-31');
  assert.equal(parcelas[0].pagamento, true);
  assert.equal(parcelas[1].pagamento, false);
  assert.equal(parcelas[2].pagamento, false);
  assert.equal(parcelas[0].valor, 3.33);
  assert.equal(parcelas[1].valor, 3.33);
  assert.equal(parcelas[2].valor, 3.34);

  // Update parcelamento keeps (Parcela X/Y)
  const updParc = await app.inject({
    method: 'PUT',
    url: `/conta/parcelamento/${parcelas[0].id}`,
    headers: { authorization: `Bearer ${tokMaria}` },
    payload: { descricao: 'MacBook', categoria: 'Investimentos' },
  });
  assert.equal(updParc.statusCode, 200);
  const afterUpd = (await app.inject({ method: 'GET', url: '/contas', headers: { authorization: `Bearer ${tokDiego}` } })).json();
  assert.ok(afterUpd.some((c: any) => c.descricao === 'MacBook (Parcela 2/3)'));

  // 4. Cross-family isolation across ALL routes
  const recA = (
    await app.inject({
      method: 'POST',
      url: '/recorrencias',
      headers: { authorization: `Bearer ${tokDiego}` },
      payload: { descricao: 'Aluguel', valor: 2000, categoria: 'Moradia', tipoCadastro: 'EXPENSE', diaVencimento: 10 },
    })
  ).json();

  const orcA = (
    await app.inject({
      method: 'PUT',
      url: '/orcamentos',
      headers: { authorization: `Bearer ${tokDiego}` },
      payload: { categoria: 'Lazer', valorLimite: 300, alertaPercentual: 80 },
    })
  ).json();

  const tarA = (
    await app.inject({
      method: 'POST',
      url: '/tarefas',
      headers: { authorization: `Bearer ${tokDiego}` },
      payload: { descricao: 'Pagar IPTU' },
    })
  ).json();

  assert.equal((await app.inject({ method: 'PATCH', url: `/conta/${parcelas[0].id}/toggle-pagamento`, headers: { authorization: `Bearer ${tokIntruso}` } })).statusCode, 403);
  assert.equal((await app.inject({ method: 'DELETE', url: `/conta/${parcelas[0].id}`, headers: { authorization: `Bearer ${tokIntruso}` } })).statusCode, 403);
  assert.equal((await app.inject({ method: 'DELETE', url: `/conta/parcelamento/${parcelas[0].id}`, headers: { authorization: `Bearer ${tokIntruso}` } })).statusCode, 403);
  assert.equal((await app.inject({ method: 'PATCH', url: `/recorrencias/${recA.id}/toggle`, headers: { authorization: `Bearer ${tokIntruso}` } })).statusCode, 403);
  assert.equal((await app.inject({ method: 'DELETE', url: `/recorrencias/${recA.id}`, headers: { authorization: `Bearer ${tokIntruso}` } })).statusCode, 403);
  assert.equal((await app.inject({ method: 'DELETE', url: `/orcamentos/${orcA.id}`, headers: { authorization: `Bearer ${tokIntruso}` } })).statusCode, 403);
  assert.equal((await app.inject({ method: 'PUT', url: `/tarefas/${tarA.id}`, headers: { authorization: `Bearer ${tokIntruso}` }, payload: { concluida: true } })).statusCode, 403);
  assert.equal((await app.inject({ method: 'DELETE', url: `/tarefas/${tarA.id}`, headers: { authorization: `Bearer ${tokIntruso}` } })).statusCode, 403);

  // 5. Budget month override + 100% exceeded push + stale 410 subscription auto-cleanup
  await app.inject({
    method: 'PUT',
    url: '/orcamentos',
    headers: { authorization: `Bearer ${tokDiego}` },
    payload: { categoria: 'Lazer', valorLimite: 200, mesReferencia: '2025-05', alertaPercentual: 80 },
  });

  await app.inject({
    method: 'POST',
    url: '/push/subscribe',
    headers: { authorization: `Bearer ${tokMaria}` },
    payload: { endpoint: 'https://push.apple.com/valid-maria', keys: { p256dh: 'p', auth: 'a' }, deviceLabel: 'iPhone Maria' },
  });
  await app.inject({
    method: 'POST',
    url: '/push/subscribe',
    headers: { authorization: `Bearer ${tokMaria}` },
    payload: { endpoint: 'https://push.apple.com/expired-410', keys: { p256dh: 'p', auth: 'a' }, deviceLabel: 'Old Phone' },
  });

  sentPushes.length = 0;
  await app.inject({
    method: 'POST',
    url: '/conta',
    headers: { authorization: `Bearer ${tokDiego}` },
    payload: {
      descricao: 'Cinema + Jantar',
      dataRegistro: '2025-05-10',
      pagamento: true,
      valorTotal: 250,
      categoria: 'Lazer',
      tipoCadastro: 'EXPENSE',
      isParcelado: false,
    },
  });

  assert.ok(sentPushes.some((p) => p.payload.notification.title.includes('Orçamento estourado: Lazer')));
  const devicesMaria = (
    await app.inject({
      method: 'GET',
      url: '/push/devices',
      headers: { authorization: `Bearer ${tokMaria}` },
    })
  ).json();
  // Stale 410 subscription must have been cleaned up automatically!
  assert.equal(devicesMaria.length, 1);
  assert.equal(devicesMaria[0].endpoint, 'https://push.apple.com/valid-maria');

  // 6. Toggle partner activity off suppresses partner push
  await app.inject({
    method: 'PUT',
    url: '/users/me',
    headers: { authorization: `Bearer ${tokMaria}` },
    payload: { notifyPartnerActivity: false },
  });
  sentPushes.length = 0;
  await app.inject({
    method: 'POST',
    url: '/tarefas',
    headers: { authorization: `Bearer ${tokDiego}` },
    payload: { descricao: 'Lavar carro' },
  });
  assert.equal(sentPushes.length, 0);

  // 7. Saldo evolucao accumulates prior balance and computes daily curve accurately
  await app.inject({
    method: 'POST',
    url: '/conta',
    headers: { authorization: `Bearer ${tokDiego}` },
    payload: {
      descricao: 'Salário Maio',
      dataRegistro: '2025-05-05',
      pagamento: true,
      valorTotal: 5000,
      categoria: 'Salário',
      tipoCadastro: 'INCOME',
      isParcelado: false,
    },
  });

  const saldoMay = (
    await app.inject({
      method: 'GET',
      url: '/contas/saldo-evolucao?startDate=2025-05-01&endDate=2025-05-15',
      headers: { authorization: `Bearer ${tokDiego}` },
    })
  ).json();
  const day05 = saldoMay.find((p: any) => p.data === '2025-05-05');
  const day10 = saldoMay.find((p: any) => p.data === '2025-05-10');
  // Prior paid expense in Jan 2024 was 3.33 -> 5000 - 3.33 = 4996.67 on May 05, then -250 = 4746.67 on May 10
  assert.equal(day05.saldo, 4996.67);
  assert.equal(day10.saldo, 4746.67);

  // 8. Remember login + Password recovery via email (remembers username + 6-digit reset code) & authenticated change-password
  const forgotRes = await app.inject({
    method: 'POST',
    url: '/auth/forgot-password',
    payload: { email: 'Diego@Nobre.com' },
  });
  assert.equal(forgotRes.statusCode, 200);
  assert.equal(sentRecoveryEmails.length, 1);
  assert.equal(sentRecoveryEmails[0].username, 'diego');
  assert.match(sentRecoveryEmails[0].code, /^\d{6}$/);

  const badCodeRes = await app.inject({
    method: 'POST',
    url: '/auth/reset-password',
    payload: { email: 'diego@nobre.com', code: '000000', newPassword: 'newpass123' },
  });
  assert.equal(badCodeRes.statusCode, 400);

  const resetOkRes = await app.inject({
    method: 'POST',
    url: '/auth/reset-password',
    payload: { email: 'diego@nobre.com', code: sentRecoveryEmails[0].code, newPassword: 'newpass123' },
  });
  assert.equal(resetOkRes.statusCode, 200);

  const loginNewPwd = await app.inject({
    method: 'POST',
    url: '/login',
    payload: { identifier: 'diego', password: 'newpass123', rememberMe: true },
  });
  assert.equal(loginNewPwd.statusCode, 200);
  const longToken = loginNewPwd.json().token;
  const jwtPayload = JSON.parse(Buffer.from(longToken.split('.')[1], 'base64url').toString());
  // rememberMe=true -> ~180 days (> 170 days)
  assert.ok(jwtPayload.exp - jwtPayload.iat > 170 * 24 * 60 * 60);

  const chgPwdRes = await app.inject({
    method: 'POST',
    url: '/auth/change-password',
    headers: { authorization: `Bearer ${longToken}` },
    payload: { currentPassword: 'newpass123', newPassword: 'finalpass123' },
  });
  assert.equal(chgPwdRes.statusCode, 200);

  await app.close();
});
