// src/services/CheckContasVencendoService.ts


// import prismaClient from "../prisma"; // Mantenha este se for o seu padrão
import prismaClient from "../prisma";
import { SendEmailService, EmailOptions } from "./SendEmailService"; // Importa a CLASSE e a INTERFACE
import { startOfDay, endOfDay, addDays } from 'date-fns';

class CheckContasVencendoService {
 public async execute() {
   console.log(`[${new Date().toISOString()}] Executando verificação de contas a vencer (E-mail)...`);

   const hoje = startOfDay(new Date());
   const dataLimite = endOfDay(addDays(hoje, 3));

   // Ajuste para prismaClient se necessário
   const contasAVencer = await prismaClient.conta.findMany({ 
     where: {
       pagamento: false,
       dataRegistro: { gte: hoje, lte: dataLimite }
     },
     include: {
       user: { select: { email: true, name: true } } 
     },
     orderBy: [
       { userId: 'asc' },          // Primeiro ordena por usuário
       { dataRegistro: 'asc' }     // Depois ordena por data
     ]
   });

   if (contasAVencer.length === 0) {
     console.log('Nenhuma conta a vencer encontrada no período.');
     return;
   }

   const contasPorUsuario: { [userId: string]: typeof contasAVencer } = {};
   for (const conta of contasAVencer) {
     if (!contasPorUsuario[conta.userId]) {
       contasPorUsuario[conta.userId] = [];
     }
     contasPorUsuario[conta.userId].push(conta);
   }

   // Instancia a CLASSE
   const emailService = new SendEmailService(); 

   for (const userId in contasPorUsuario) {
     const contasDoUsuario = contasPorUsuario[userId];
     // Verifica se o usuário ainda existe (pode ter sido deletado)
     if (!contasDoUsuario[0]?.user) continue; 
     const usuario = contasDoUsuario[0].user;

     let corpoEmail = `Olá ${usuario.name},\n\nVocê tem as seguintes contas vencendo nos próximos dias:\n\n`;
     contasDoUsuario.forEach((conta: any) => {
       corpoEmail += `- ${conta.descricao} (R$ ${conta.valor.toFixed(2)}) - Vencimento: ${new Date(conta.dataRegistro).toLocaleDateString('pt-BR')}\n`;
     });
     corpoEmail += `\nAcesse ${process.env.FRONTEND_URL || 'seu aplicativo'} para mais detalhes.\n\nAtenciosamente,\nEquipe ${process.env.APP_NAME || 'Finanças'}`;

     try {
       // Monta o objeto EmailOptions
       const emailData: EmailOptions = { 
         to: usuario.email,
         subject: `Lembrete: Contas a Vencer - ${process.env.APP_NAME || 'Finanças'}`,
         text: corpoEmail
         // html: '<p>Versão HTML...</p>' // Opcional
       };

       // Chama o método execute com o objeto
       await emailService.execute(emailData); 
       console.log(`Email de lembrete enviado para ${usuario.email}`);

     } catch (error) {
       console.error(`Erro ao enviar email para ${usuario.email}:`, error);
     }
   }
   console.log(`Verificação (E-mail) concluída. ${Object.keys(contasPorUsuario).length} usuário(s) notificado(s).`);
 }
}

export { CheckContasVencendoService };