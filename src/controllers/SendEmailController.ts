// src/controllers/SendEmailController.ts
import { FastifyRequest, FastifyReply } from 'fastify';
import { SendEmailService, EmailOptions } from '../services/SendEmailService'; // Importa CLASSE e INTERFACE
import { CommentRequestBody } from '../type'; // Seu tipo para o corpo da requisição

class SendEmailController {
 async handle(request: FastifyRequest<{ Body: CommentRequestBody }>, reply: FastifyReply) {
   const formData = request.body;

   // Instancia a CLASSE
   const emailService = new SendEmailService(); 

   // Define para onde este formulário deve ser enviado
   const recipientEmail = process.env.EMAIL_RECEIVE_FORM || process.env.EMAIL_USER;

   if (!recipientEmail) {
     console.error("Erro: Email destinatário do formulário não configurado (EMAIL_RECEIVE_FORM ou EMAIL_USER no .env)");
     return reply.status(500).send({ success: false, message: "Erro interno do servidor." });
   }

   // Monta as opções do e-mail
   const emailData: EmailOptions = {
     to: recipientEmail,
     subject: `Novo Contato do App Finanças: ${formData.name}`, // Assunto mais específico
     text: `Você recebeu uma nova mensagem:\n\nNome: ${formData.name}\nEmail: ${formData.email}\nNúmero: ${formData.number}\nMensagem:\n${formData.message}`,
     replyTo: formData.email // Importante: Define o Reply-To para responder diretamente ao usuário
   };

   try {
     // Chama o método execute da CLASSE
     await emailService.execute(emailData); 
     reply.send({ success: true, message: 'Mensagem enviada com sucesso!' });

   } catch (error: any) {
     console.error("Erro no SendEmailController:", error) // Log mais detalhado no backend
     reply.status(500).send({ success: false, message: "Falha ao enviar a mensagem. Tente novamente mais tarde." }); // Mensagem genérica para o frontend
   }
 }
}

export { SendEmailController };