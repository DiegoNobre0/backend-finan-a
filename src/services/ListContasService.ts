// import prismaClient from "../prisma";

// class ListCommentsService{

//     async execute(){
//         const commentsList = await prismaClient.comment.findMany();

//         return commentsList;
//     }
// }

// export {ListCommentsService}

import prismaClient from '../prisma';

class ListContasService {
  async execute() {
    const commentsList = await prismaClient.conta.findMany({
      where: {
        // id_post: id_post,
      },
    });
   
    return commentsList;
  }
}

export { ListContasService };
