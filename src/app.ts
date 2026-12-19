import fastify, { FastifyInstance } from "fastify";
import { registerSwagger } from "./config/swagger";

import { fastifyLogger } from "./config/logger";
import { registerCorrelation } from "./plugins/correlation";
import projectRoutes from "./routes/projects";
import type { TypeBoxTypeProvider } from "@fastify/type-provider-typebox";

export function buildApp(): FastifyInstance {
  const app = fastify({
    logger: fastifyLogger,
    disableRequestLogging: true,
    ajv: {
      customOptions: {
        removeAdditional: false,
      },
    },
  });

  app.withTypeProvider<TypeBoxTypeProvider>();

  registerCorrelation(app);

  app.setErrorHandler((error, request, reply) => {
    request.log.error(
      {
        level: "error",
        method: request.method,
        route: request.routeOptions?.url ?? request.url,
        datasource: "github",
        reason: error.message,
      },
      "request failed"
    );
    reply
      .code(error.statusCode ?? 500)
      .send({ error: { message: "Internal server error" } });
  });

  registerSwagger(app);

  app.register(projectRoutes, { prefix: "/projects" });

  return app;
}
