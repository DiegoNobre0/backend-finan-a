import prismaClient from "../prisma";

interface DeleteContaProps{
    id: string;
}

class DeleteContaService{
    async execute({id} : DeleteContaProps){
        if(!id){
            throw new Error("Solicitação invalid.")
        }

        const findConta = await prismaClient.conta.findFirst({
            where:{
                id: id
            }
        })

        if(!findConta){
            throw new Error("Conta não existente")
        }

        await prismaClient.conta.delete({
            where:{
                id: findConta.id
            }
        })

        return{message: "Deletado com sucesso!"}
    }
}

export {DeleteContaService}