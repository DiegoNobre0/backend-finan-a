import Fastify from "fastify";
import cors from "@fastify/cors";
import { routes } from "./routes";
import dotenv from "dotenv";
import jwt from "@fastify/jwt";

dotenv.config();

const app = Fastify({ logger: true });

app.setErrorHandler((error, request, reply) => {
  reply.code(400).send({ message: error.message });
});

const buildApp = async () => {
  await app.register(cors, { origin: "*" });

  await app.register(jwt, {
    secret: process.env.JWT_SECRET as string,
  });

  await app.register(routes);

  return app;
};

// Se não estiver na Vercel (ou seja, rodando localmente)
if (process.env.NODE_ENV !== "production") {
  buildApp().then((server) => {
    server.listen({ port: 3333, host: "0.0.0.0" }, (err, address) => {
      if (err) throw err;
      console.log(`🚀 Server running at ${address}`);
    });
  });
}

// Exporta o handler para a Vercel (modo serverless)
export default async function handler(req: any, res: any) {
  const server = await buildApp();
  await server.ready();
  server.server.emit("request", req, res);
}
