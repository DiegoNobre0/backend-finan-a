import prismaClient from '../prisma';

interface UpdateContaProps {
    id: string; // ID da conta a ser editada
    descricao?: string;
    dataRegistro?: Date;
    pagamento?: boolean;
    valor?: number;
    categoria?: string;
    tipoCadastro?: string;
}

class UpdateContasService {
    async execute({ id, descricao, dataRegistro, pagamento, valor, categoria, tipoCadastro }: UpdateContaProps) {
        // Verifica se a conta existe
        const contaExists = await prismaClient.conta.findUnique({
            where: { id }
        });

        if (!contaExists) {
            throw new Error('Conta não encontrada!');
        }

        // Atualiza os dados
        const updatedConta = await prismaClient.conta.update({
            where: { id },
            data: {
                ...(descricao && { descricao }),
                ...(dataRegistro && { dataRegistro }),
                ...(pagamento !== undefined && { pagamento }),
                ...(valor && { valor }),
                ...(categoria && { categoria }),
                ...(tipoCadastro && { tipoCadastro })
            }
        });

        return updatedConta;
    }
}

export { UpdateContasService };