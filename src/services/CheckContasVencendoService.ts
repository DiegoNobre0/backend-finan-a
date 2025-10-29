// src/services/CheckContasVencendoService.ts

import prismaClient from "../prisma";
import { SendEmailService, EmailOptions } from "./SendEmailService";
import { startOfDay, endOfDay, addDays } from 'date-fns';
// Removidos imports de Prisma e tipos explícitos que não usaremos mais diretamente aqui

class CheckContasVencendoService {
 public async execute() {
   console.log(`[${new Date().toISOString()}] Executando verificação de contas a vencer (E-mail)...`);

   const hoje = startOfDay(new Date());
   const dataLimite = endOfDay(addDays(hoje, 3));

   // Deixe o TypeScript inferir o tipo a partir do include
   const contasAVencer = await prismaClient.conta.findMany({
     where: {
       pagamento: false,
       dataRegistro: { gte: hoje, lte: dataLimite }
       // userId: { not: null } // Removido por enquanto
     },
     include: { // O include garante que 'user' estará presente
       user: {
         select: {
           email: true, name: true,
           notificationEmails: true
         }
       }
     },
     orderBy: [
       { userId: 'asc' },
       { dataRegistro: 'asc' }
     ]
   });

   if (contasAVencer.length === 0) {
     console.log('Nenhuma conta a vencer encontrada no período.');
     return;
   }

   const contasPorUsuario: { [userId: string]: typeof contasAVencer } = {};
   for (const conta of contasAVencer) {
     if (conta.userId && !contasPorUsuario[conta.userId]) {
       contasPorUsuario[conta.userId] = [];
     }
     if (conta.userId) {
       contasPorUsuario[conta.userId].push(conta);
     }
   }

   const emailService = new SendEmailService();

   for (const userId in contasPorUsuario) {
     const contasDoUsuario = contasPorUsuario[userId];

     if (!contasDoUsuario || contasDoUsuario.length === 0 || !contasDoUsuario[0].user) {
       console.warn(`Dados de usuário ausentes para userId: ${userId}.`);
       continue;
     }
     const usuario = contasDoUsuario[0].user;

     const appName = process.env.APP_NAME || 'Nobre Financeiro';
     const appUrl = process.env.FRONTEND_URL || 'https://nobre-financeiro.vercel.app';
     const hojeFormatado = new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: 'long' });

     // --- **** CORPO DO E-MAIL COMPLETO **** ---

     // 1. Versão TEXTO PURO (Completa)
     let textVersion = `Olá ${usuario.name},\n\n`;
     textVersion += `Este é um lembrete amigável de que as seguintes contas estão vencendo nos próximos dias (referência do dia ${hojeFormatado}):\n\n`;
     contasDoUsuario.forEach((conta) => { // Removido 'any'
       const dataVenc = new Date(conta.dataRegistro).toLocaleDateString('pt-BR');
       const valorFormatado = conta.valor.toFixed(2);
       textVersion += `--------------------------------\n`;
       textVersion += `Descrição: ${conta.descricao}\n`;
       textVersion += `Valor: R$ ${valorFormatado}\n`;
       textVersion += `Vencimento: ${dataVenc}\n`;
     });
     textVersion += `--------------------------------\n\n`;
     textVersion += `Para gerenciar suas finanças, acesse:\n`;
     textVersion += `${appUrl}\n\n`;
     textVersion += `Atenciosamente,\nEquipe ${appName}`;

     // 2. Versão HTML (Completa)
     let htmlVersion = `
       <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #ddd; border-radius: 8px;">
         <h2 style="color: #004a99; border-bottom: 2px solid #eee; padding-bottom: 10px;">Lembrete de Vencimento - ${appName}</h2>
         <p>Olá ${usuario.name},</p>
         <p>Este é um lembrete amigável de que as seguintes contas estão vencendo nos próximos dias (referência do dia ${hojeFormatado}):</p>
         <div style="margin-top: 20px; margin-bottom: 20px;">
     `;
     contasDoUsuario.forEach((conta) => { // Removido 'any'
       const dataVenc = new Date(conta.dataRegistro).toLocaleDateString('pt-BR');
       const valorFormatado = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(conta.valor);
       htmlVersion += `
         <div style="padding: 12px 0; border-bottom: 1px solid #eee;">
           <strong style="font-size: 1.1em; color: #333;">${conta.descricao}</strong><br>
           <strong>Valor:</strong> <span style="color: #D9534F; font-weight: bold;">${valorFormatado}</span><br>
           <strong>Vencimento:</strong> ${dataVenc}
         </div>
       `;
     });
     htmlVersion += `
         </div>
         <p style="text-align: center; margin-top: 25px;">
           <a href="${appUrl}" style="background-color: #007bff; color: #ffffff; text-decoration: none; padding: 12px 20px; border-radius: 5px; font-weight: bold; display: inline-block;">
             Acessar Minhas Finanças
           </a>
         </p>
         <p style="margin-top: 30px; font-size: 0.9em; color: #777;">
           Atenciosamente,<br>
           Equipe ${appName}
         </p>
       </div>
     `;
     // --- **** FIM DO CORPO DO E-MAIL **** ---


     // Monta destinatários (sem mudança)
     const destinatarios = [usuario.email];
     if (usuario.notificationEmails && Array.isArray(usuario.notificationEmails)) {
       usuario.notificationEmails.forEach(email => {
         if (email && /\S+@\S+\.\S+/.test(email)) { destinatarios.push(email); }
       });
     }
     const toEmails = [...new Set(destinatarios)].join(', ');

     // Envia email (sem mudança)
     try {
       const emailData: EmailOptions = {
         to: toEmails,
         subject: `Lembrete: Contas a Vencer - ${appName}`,
         text: textVersion, // Usa a versão completa
         html: htmlVersion  // Usa a versão completa
       };
       await emailService.execute(emailData);
       console.log(`Email de lembrete enviado para ${toEmails}`);
     } catch (error) {
         console.error(`Erro ao enviar email para ${toEmails}:`, error);
     }
   }
   console.log(`Verificação (E-mail) concluída.`);
 }
}

export { CheckContasVencendoService };