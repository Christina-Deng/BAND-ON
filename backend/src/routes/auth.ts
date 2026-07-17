import type { FastifyInstance } from 'fastify';
import * as authService from '../services/authService.js';
import { authenticate } from '../middleware/authenticate.js';
import { toHttpError } from '../lib/httpError.js';

export async function registerAuthRoutes(app: FastifyInstance) {
  app.post('/auth/register', async (request, reply) => {
    const body = request.body as {
      email?: string;
      password?: string;
      displayName?: string;
    };

    if (!body.email || !body.password || !body.displayName) {
      return reply.status(400).send({
        error: { code: 'VALIDATION_ERROR', message: '请填写邮箱、密码和昵称' },
      });
    }

    try {
      const user = await authService.register({
        email: body.email,
        password: body.password,
        displayName: body.displayName,
      });
      return reply.status(201).send({ user });
    } catch (error) {
      const err = toHttpError(error);
      return reply.status(err.statusCode ?? 500).send({
        error: { code: 'REGISTER_FAILED', message: err.message },
      });
    }
  });

  app.post('/auth/login', async (request, reply) => {
    const body = request.body as { email?: string; password?: string };
    if (!body.email || !body.password) {
      return reply.status(400).send({
        error: { code: 'VALIDATION_ERROR', message: '请填写邮箱和密码' },
      });
    }

    try {
      const { user, token } = await authService.login({
        email: body.email,
        password: body.password,
      });
      reply.setCookie('token', token, {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        maxAge: 7 * 24 * 60 * 60,
      });
      return { user, token };
    } catch (error) {
      const err = toHttpError(error);
      return reply.status(err.statusCode ?? 500).send({
        error: { code: 'LOGIN_FAILED', message: err.message },
      });
    }
  });

  app.post('/auth/logout', async (_request, reply) => {
    reply.clearCookie('token', { path: '/' });
    return { ok: true };
  });

  app.get('/auth/me', { preHandler: authenticate }, async (request, reply) => {
    const user = await authService.getMe(request.userId!);
    if (!user) {
      return reply.status(401).send({
        error: { code: 'UNAUTHORIZED', message: '用户不存在' },
      });
    }
    return { user };
  });

  app.patch('/auth/me', { preHandler: authenticate }, async (request, reply) => {
    const body = request.body as {
      displayName?: string;
      themePreference?: string | null;
      localePreference?: string | null;
    };

    try {
      const user = await authService.updateMe(request.userId!, body);
      return { user };
    } catch (error) {
      const err = toHttpError(error);
      const message =
        err.message === 'Display name is required'
          ? '昵称不能为空'
          : err.message === 'Display name is too long'
            ? '昵称不能超过 50 个字符'
            : err.message === 'Invalid theme preference'
              ? '无效的外观主题'
              : err.message === 'Invalid locale preference'
                ? '无效的语言设置'
                : err.message === 'No fields to update'
                ? '没有可更新的内容'
                : err.message;
      return reply.status(err.statusCode ?? 500).send({
        error: { code: 'UPDATE_FAILED', message },
      });
    }
  });

  app.post('/auth/change-password', { preHandler: authenticate }, async (request, reply) => {
    const body = request.body as {
      currentPassword?: string;
      newPassword?: string;
    };

    if (!body.currentPassword || !body.newPassword) {
      return reply.status(400).send({
        error: { code: 'VALIDATION_ERROR', message: '请填写当前密码和新密码' },
      });
    }

    try {
      await authService.changePassword(request.userId!, {
        currentPassword: body.currentPassword,
        newPassword: body.newPassword,
      });
      return { ok: true };
    } catch (error) {
      const err = toHttpError(error);
      const message =
        err.message === 'Current password is incorrect'
          ? '当前密码不正确'
          : err.message;
      return reply.status(err.statusCode ?? 500).send({
        error: { code: 'PASSWORD_CHANGE_FAILED', message },
      });
    }
  });
}
