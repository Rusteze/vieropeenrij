import type { Env } from "./env";
import { securityHeaders } from "./security-headers";

export { securityHeaders };

function defaultAllowedOrigins(): string[] {
  return [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:3001",
    "http://127.0.0.1:3001",
  ];
}

export function parseAllowedOrigins(env: Env): string[] {
  const raw = (env.ALLOWED_ORIGINS ?? "").trim();
  if (!raw) return defaultAllowedOrigins();
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

export function jsonHeaders(env: Env, request: Request): HeadersInit | null {
  const origin = request.headers.get("Origin");
  const allowed = parseAllowedOrigins(env);
  if (origin && !allowed.includes(origin)) return null;

  const headers: Record<string, string> = {
    "content-type": "application/json",
    ...securityHeaders(),
  };
  if (origin) {
    headers["access-control-allow-origin"] = origin;
    headers["vary"] = "Origin";
    headers["access-control-allow-methods"] = "GET,POST,OPTIONS";
    headers["access-control-allow-headers"] = "content-type";
  }
  return headers;
}

export function json(env: Env, request: Request, data: unknown, status = 200): Response {
  const headers = jsonHeaders(env, request);
  if (!headers) {
    return new Response(JSON.stringify({ error: "Forbidden" }), {
      status: 403,
      headers: {
        "content-type": "application/json",
        ...securityHeaders(),
      },
    });
  }
  return new Response(JSON.stringify(data), { status, headers });
}

export function handleOptions(request: Request, env: Env): Response {
  const origin = request.headers.get("Origin");
  const allowed = parseAllowedOrigins(env);
  if (origin && !allowed.includes(origin)) {
    return new Response(null, { status: 403, headers: securityHeaders() });
  }
  const headers: Record<string, string> = {
    ...securityHeaders(),
    "access-control-allow-methods": "GET,POST,OPTIONS",
    "access-control-allow-headers": "content-type",
    "access-control-max-age": "86400",
  };
  if (origin) {
    headers["access-control-allow-origin"] = origin;
    headers["vary"] = "Origin";
  }
  return new Response(null, { status: 204, headers });
}
