import { FastifyRequest, FastifyReply } from 'fastify';

export async function authMiddleware(request: FastifyRequest, reply: FastifyReply) {
    try {
        // O método 'jwtVerify' vem do plugin @fastify/jwt que registramos.
        // Ele automaticamente busca o token no header "Authorization: Bearer <token>"
        // e o valida usando o nosso JWT_SECRET.
        await request.jwtVerify();

        // Se o token for válido, os dados dele (payload) são decodificados
        // e ficam disponíveis em 'request.user'.
        // Agora sabemos quem é o usuário (request.user.sub == userId).
        
    } catch (err) {
        // Se jwtVerify() der erro (token inválido, expirado ou ausente),
        // ele entra no catch.
        reply.status(401).send({ message: 'Não autorizado: Token inválido ou expirado.' });
    }
}