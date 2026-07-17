import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { buildApp } from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';

const USER = {
  email: 'bearer-auth@test.com',
  password: 'secret123',
  displayName: 'Bearer测试',
};

describe('Bearer auth', () => {
  let app: Awaited<ReturnType<typeof buildApp>>;

  beforeAll(async () => {
    app = await buildApp();
    await app.ready();
    await app.inject({
      method: 'POST',
      url: '/auth/register',
      payload: USER,
    });
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email: USER.email } });
    await app.close();
    await prisma.$disconnect();
  });

  it('login response includes token and cookie still works for /auth/me', async () => {
    const login = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: { email: USER.email, password: USER.password },
    });
    expect(login.statusCode).toBe(200);
    const body = login.json();
    expect(body.user.email).toBe(USER.email);
    expect(typeof body.token).toBe('string');
    expect(body.token.length).toBeGreaterThan(10);

    const cookie = login.cookies.find((c) => c.name === 'token');
    expect(cookie?.value).toBeTruthy();

    const meCookie = await app.inject({
      method: 'GET',
      url: '/auth/me',
      headers: { cookie: `token=${cookie!.value}` },
    });
    expect(meCookie.statusCode).toBe(200);
    expect(meCookie.json().user.email).toBe(USER.email);
  });

  it('Authorization Bearer alone can call /auth/me', async () => {
    const login = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: { email: USER.email, password: USER.password },
    });
    const { token } = login.json();

    const me = await app.inject({
      method: 'GET',
      url: '/auth/me',
      headers: { authorization: `Bearer ${token}` },
    });
    expect(me.statusCode).toBe(200);
    expect(me.json().user.email).toBe(USER.email);
  });

  it('invalid Bearer returns 401', async () => {
    const me = await app.inject({
      method: 'GET',
      url: '/auth/me',
      headers: { authorization: 'Bearer not-a-real-token' },
    });
    expect(me.statusCode).toBe(401);
  });
});
