import type { FastifyReply, FastifyRequest } from 'fastify';
import { verifyToken } from '../services/authService.js';

declare module 'fastify' {
  interface FastifyRequest {
    userId?: string;
  }
}

function extractToken(request: FastifyRequest): string | undefined {
  const cookieToken = request.cookies.token;
  if (cookieToken) return cookieToken;

  const header = request.headers.authorization;
  if (!header) return undefined;
  const match = /^Bearer\s+(.+)$/i.exec(header);
  return match?.[1]?.trim() || undefined;
}

export async function authenticate(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  const token = extractToken(request);
  if (!token) {
    return reply.status(401).send({ error: { code: 'UNAUTHORIZED', message: '未登录' } });
  }

  try {
    const payload = verifyToken(token);
    request.userId = payload.userId;
  } catch {
    return reply.status(401).send({ error: { code: 'UNAUTHORIZED', message: '登录已失效' } });
  }
}
