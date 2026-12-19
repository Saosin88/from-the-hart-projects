import { randomUUID } from "node:crypto";
import type { FastifyInstance } from "fastify";

export const CORRELATION_ID_HEADER = "x-correlation-id";
const UUID_V4 =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function resolveCorrelationId(
  header: string | string[] | undefined
): string {
  const value = Array.isArray(header) ? header[0] : header;
  return typeof value === "string" && UUID_V4.test(value)
    ? value
    : randomUUID();
}

export function registerCorrelation(app: FastifyInstance): void {
  app.addHook("onRequest", async (request, reply) => {
    const correlationId = resolveCorrelationId(
      request.headers[CORRELATION_ID_HEADER]
    );
    reply.header(CORRELATION_ID_HEADER, correlationId);
    request.log = request.log.child({ correlation_id: correlationId });
  });

  app.addHook("onResponse", async (request, reply) => {
    const route = request.routeOptions?.url ?? "unknown";
    if (route.endsWith("/health")) {
      return;
    }
    request.log.info(
      {
        method: request.method,
        route,
        status: reply.statusCode,
        duration_ms: Math.round(reply.elapsedTime),
      },
      "request completed"
    );
  });
}
