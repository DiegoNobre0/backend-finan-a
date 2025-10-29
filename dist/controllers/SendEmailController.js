"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SendEmailController = void 0;
const SendEmailService_1 = require("../services/SendEmailService"); // Importa CLASSE e INTERFACE
class SendEmailController {
    handle(request, reply) {
        return __awaiter(this, void 0, void 0, function* () {
            const formData = request.body;
            // Instancia a CLASSE
            const emailService = new SendEmailService_1.SendEmailService();
            // Define para onde este formulário deve ser enviado
            const recipientEmail = process.env.EMAIL_RECEIVE_FORM || process.env.EMAIL_USER;
            if (!recipientEmail) {
                console.error("Erro: Email destinatário do formulário não configurado (EMAIL_RECEIVE_FORM ou EMAIL_USER no .env)");
                return reply.status(500).send({ success: false, message: "Erro interno do servidor." });
            }
            // Monta as opções do e-mail
            const emailData = {
                to: recipientEmail,
                subject: `Novo Contato do App Finanças: ${formData.name}`, // Assunto mais específico
                text: `Você recebeu uma nova mensagem:\n\nNome: ${formData.name}\nEmail: ${formData.email}\nNúmero: ${formData.number}\nMensagem:\n${formData.message}`,
                replyTo: formData.email // Importante: Define o Reply-To para responder diretamente ao usuário
            };
            try {
                // Chama o método execute da CLASSE
                yield emailService.execute(emailData);
                reply.send({ success: true, message: 'Mensagem enviada com sucesso!' });
            }
            catch (error) {
                console.error("Erro no SendEmailController:", error); // Log mais detalhado no backend
                reply.status(500).send({ success: false, message: "Falha ao enviar a mensagem. Tente novamente mais tarde." }); // Mensagem genérica para o frontend
            }
        });
    }
}
exports.SendEmailController = SendEmailController;
