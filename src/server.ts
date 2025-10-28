import Fastify from "fastify";
import cors from '@fastify/cors'
import { routes } from "./routes";
import dotenv from 'dotenv';
import jwt from '@fastify/jwt'; // 1. Importe o JWT

dotenv.config();

const app = Fastify({logger:true})

app.setErrorHandler((error, request, reply) =>{
    reply.code(400).send({message: error.message})
})

const start = async () => {
    
    await app.register(cors);

    await app.register(jwt, {
        secret: process.env.JWT_SECRET as string, // Pega o segredo do .env
    });
    
    await app.register(routes);

    try{
        await app.listen({port: 3333})
    }catch(err){
        process.exit(1)
    }
}


start();