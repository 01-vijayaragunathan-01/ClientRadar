// ─── Authentication ───────────────────────────────────────────────────────────
// Exercises the real Express app against a real database: registration, login,
// session cookies, and the rejection paths.

import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { app, registerUser, request } from '../helpers/api';
import { disconnect, prisma, resetDatabase } from '../helpers/db';

beforeEach(async () => {
  await resetDatabase();
});

afterAll(async () => {
  await disconnect();
});

describe('registration — normal path', () => {
  it('creates an account and returns the user without a password hash', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Arjun K',
        email: 'arjun@clientradar.test',
        password: 'a-good-password',
        confirmPassword: 'a-good-password',
      })
      .expect(201);

    expect(response.body.success).toBe(true);
    expect(response.body.data.user.email).toBe('arjun@clientradar.test');

    // The hash must never leave the server, in any field, under any name.
    expect(JSON.stringify(response.body)).not.toMatch(/passwordHash|\$2[aby]\$/);
  });

  it('stores the password as a bcrypt hash, never as plaintext', async () => {
    await registerUser({ email: 'hashcheck@clientradar.test', password: 'plaintext-secret' });

    const stored = await prisma.user.findUnique({ where: { email: 'hashcheck@clientradar.test' } });

    expect(stored?.passwordHash).toMatch(/^\$2[aby]\$\d{2}\$/);
    expect(stored?.passwordHash).not.toContain('plaintext-secret');
    expect(stored?.passwordHash).toHaveLength(60);
  });

  it('issues an httpOnly session cookie', async () => {
    const user = await registerUser();
    const session = user.cookies.find((c) => c.startsWith('cr_session='));

    expect(session).toBeDefined();
    expect(session).toMatch(/HttpOnly/i);
  });
});

describe('registration — rejections', () => {
  it('rejects a duplicate email with 409, not 500', async () => {
    await registerUser({ email: 'taken@clientradar.test' });

    const response = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Someone Else',
        email: 'taken@clientradar.test',
        password: 'another-password',
        confirmPassword: 'another-password',
      })
      .expect(409);

    expect(response.body.error.code).toBe('EMAIL_IN_USE');
  });

  it('rejects an invalid email with a field-level message', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Bad Email',
        email: 'not-an-email',
        password: 'a-good-password',
        confirmPassword: 'a-good-password',
      })
      .expect(400);

    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(JSON.stringify(response.body.error.details)).toContain('email');
  });

  it('rejects mismatched passwords', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Mismatch',
        email: 'mismatch@clientradar.test',
        password: 'password-one',
        confirmPassword: 'password-two',
      })
      .expect(400);
  });

  it('rejects a short password', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Short',
        email: 'short@clientradar.test',
        password: 'abc',
        confirmPassword: 'abc',
      })
      .expect(400);
  });
});

describe('login', () => {
  it('signs in with correct credentials', async () => {
    const user = await registerUser({ email: 'login@clientradar.test', password: 'correct-password' });

    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: user.email, password: 'correct-password' })
      .expect(200);

    expect(response.body.data.user.email).toBe('login@clientradar.test');
  });

  it('rejects a wrong password with 401', async () => {
    const user = await registerUser({ password: 'correct-password' });

    await request(app)
      .post('/api/auth/login')
      .send({ email: user.email, password: 'wrong-password' })
      .expect(401);
  });

  it('gives the same message for an unknown email as for a wrong password', async () => {
    const user = await registerUser({ password: 'correct-password' });

    const wrongPassword = await request(app)
      .post('/api/auth/login')
      .send({ email: user.email, password: 'wrong-password' })
      .expect(401);

    const unknownEmail = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@clientradar.test', password: 'any-password' })
      .expect(401);

    // Distinguishing the two would turn the login form into an account oracle.
    expect(wrongPassword.body.error.message).toBe(unknownEmail.body.error.message);
  });
});

describe('session', () => {
  it('returns the current user for a valid session', async () => {
    const user = await registerUser();

    const response = await request(app)
      .get('/api/auth/me')
      .set('Cookie', user.cookies)
      .expect(200);

    expect(response.body.data.user.id).toBe(user.id);
  });

  it('rejects an unauthenticated request with 401', async () => {
    await request(app).get('/api/auth/me').expect(401);
  });

  it('rejects a forged session cookie', async () => {
    await request(app)
      .get('/api/auth/me')
      .set('Cookie', ['cr_session=not-a-real-jwt'])
      .expect(401);
  });

  it('rejects a session for a user who has since been deleted', async () => {
    const user = await registerUser();
    await prisma.user.delete({ where: { id: user.id } });

    // A valid signature only proves we issued the token, not that the account
    // still exists — so the middleware confirms against the database.
    await request(app).get('/api/auth/me').set('Cookie', user.cookies).expect(401);
  });

  it('clears the cookie on logout', async () => {
    const user = await registerUser();

    const response = await request(app)
      .post('/api/auth/logout')
      .set('Cookie', user.cookies)
      .expect(200);

    const cleared = (response.headers['set-cookie'] as unknown as string[]).find((c) =>
      c.startsWith('cr_session=')
    );
    expect(cleared).toMatch(/cr_session=;/);
  });
});
