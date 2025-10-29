import Fastify from "fastify";
import cors from "@fastify/cors";
import { routes } from "./routes";
import dotenv from "dotenv";
import jwt from "@fastify/jwt";

dotenv.config();

export async function buildApp() {
  const app = Fastify({ logger: true });

  app.setErrorHandler((error, request, reply) => {
    reply.code(400).send({ message: error.message });
  });

  await app.register(cors);
  await app.register(jwt, {
    secret: process.env.JWT_SECRET as string,
  });
  await app.register(routes);

  return app;
}

// Modo local (npm run dev)
if (process.env.NODE_ENV !== "production") {
  const start = async () => {
    const app = await buildApp();
    try {
      await app.listen({ port: 3333 });
      console.log("🚀 Servidor rodando em http://localhost:3333");
    } catch (err) {
      console.error(err);
      process.exit(1);
    }
  };
  start();
}

// Modo serverless (Vercel)
export default async function handler(req: any, res: any) {
  const app = await buildApp();
  await app.ready();
  app.server.emit("request", req, res);
}
