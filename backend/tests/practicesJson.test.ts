import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { buildApp } from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';

const USER = {
  email: 'practice-json@test.com',
  password: 'secret123',
  displayName: '练习用户',
};

async function registerAndLogin(
  app: Awaited<ReturnType<typeof buildApp>>,
  user: typeof USER,
) {
  await app.inject({
    method: 'POST',
    url: '/auth/register',
    payload: user,
  });

  const login = await app.inject({
    method: 'POST',
    url: '/auth/login',
    payload: { email: user.email, password: user.password },
  });

  const cookie = login.cookies.find((c) => c.name === 'token');
  if (!cookie?.value) throw new Error('missing auth cookie');
  return cookie.value;
}

describe('POST /practices JSON', () => {
  let app: Awaited<ReturnType<typeof buildApp>>;
  let cookie: string;
  let bandId: string;
  let multipartBandId: string;

  beforeAll(async () => {
    app = await buildApp();
    await app.ready();
    cookie = await registerAndLogin(app, USER);

    const bandRes = await app.inject({
      method: 'POST',
      url: '/bands',
      cookies: { token: cookie },
      payload: { name: 'JSON练习乐队' },
    });
    bandId = bandRes.json().band.id;

    const multipartBandRes = await app.inject({
      method: 'POST',
      url: '/bands',
      cookies: { token: cookie },
      payload: { name: 'Multipart练习乐队' },
    });
    multipartBandId = multipartBandRes.json().band.id;
  });

  afterAll(async () => {
    await prisma.practiceLog.deleteMany({
      where: { band: { name: { in: ['JSON练习乐队', 'Multipart练习乐队'] } } },
    });
    await prisma.bandMember.deleteMany({
      where: { user: { email: USER.email } },
    });
    await prisma.band.deleteMany({
      where: { name: { in: ['JSON练习乐队', 'Multipart练习乐队'] } },
    });
    await prisma.user.deleteMany({ where: { email: USER.email } });
    await app.close();
    await prisma.$disconnect();
  });

  it('creates practice with JSON body', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/practices',
      cookies: { token: cookie },
      headers: { 'content-type': 'application/json' },
      payload: { bandId, durationMinutes: 30, note: '练了' },
    });

    expect(res.statusCode).toBe(201);
    expect(res.json().practice.durationMinutes).toBe(30);
    expect(res.json().practice.note).toBe('练了');
  });

  it('returns 409 on duplicate same-day check-in', async () => {
    const duplicate = await app.inject({
      method: 'POST',
      url: '/practices',
      cookies: { token: cookie },
      headers: { 'content-type': 'application/json' },
      payload: { bandId, durationMinutes: 45 },
    });

    expect(duplicate.statusCode).toBe(409);
  });

  it('multipart path still works without audio', async () => {
    const boundary = '----practiceJsonBoundary';
    const body = [
      `--${boundary}`,
      'Content-Disposition: form-data; name="bandId"',
      '',
      multipartBandId,
      `--${boundary}`,
      'Content-Disposition: form-data; name="durationMinutes"',
      '',
      '20',
      `--${boundary}--`,
      '',
    ].join('\r\n');

    const res = await app.inject({
      method: 'POST',
      url: '/practices',
      cookies: { token: cookie },
      headers: { 'content-type': `multipart/form-data; boundary=${boundary}` },
      payload: body,
    });

    expect(res.statusCode).toBe(201);
    expect(res.json().practice.durationMinutes).toBe(20);
  });
});
