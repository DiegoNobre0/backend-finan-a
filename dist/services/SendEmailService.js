"use strict";
// import nodemailer from 'nodemailer';
// import dotenv from 'dotenv';
// dotenv.config();
// const transporter = nodemailer.createTransport({
//   host: process.env.EMAIL_HOST,
//   port: Number(process.env.EMAIL_PORT),
//   secure: false,
//   auth: {
//     user: process.env.EMAIL_USER,
//     pass: process.env.EMAIL_PASS,
//   },
//   logger: true
// });
// transporter.verify((error: Error | null, success: boolean) => {
//   if (error) {
//     console.error('Erro ao configurar o transporte de email:', error);
//   } else {
//     console.log('Configuração de email bem-sucedida');
//   }
// });
// interface FormData {
//   name: string;
//   email: string;
//   message: string;
//   number: string;
// }
// const SendEmailService = async (formData: FormData): Promise<{ success: boolean; message: string }> => {
//   const { name, email, message, number } = formData;
//   const mailOptions = {
//     from: process.env.EMAIL_USER,
//     to: process.env.EMAIL_USER,
//     subject: 'Novo Formulário Recebido',
//     text: `Nome: ${name}\nEmail: ${email}\nNúmero: ${number}\nMensagem: ${message}`,
//   };
//   try {
//     await transporter.sendMail(mailOptions);
//     return { success: true, message: 'Email enviado com sucesso!' };
//   } catch (error: any) {
//     console.error('Erro ao enviar email:', error);
//     throw error;  
//   }
// };
// export { SendEmailService };
