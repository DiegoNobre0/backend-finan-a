import prismaClient from "../prisma";

interface DeleteContaProps {
    id: string;
}

class DeleteContaService {
    async execute({ id }: DeleteContaProps) {
        if (!id) {
            throw new Error("ID é obrigatório.");  // Mensagem mais específica
        }

        const findConta = await prismaClient.conta.findUnique({
            where: {
                id: id,
            },
        });

        if (!findConta) {
            throw new Error("Conta não encontrada");
        }

        await prismaClient.conta.delete({
            where: {
                id: findConta.id,
            },
        });

        return { message: "Conta excluída com sucesso!" };
    }
}

export { DeleteContaService };
