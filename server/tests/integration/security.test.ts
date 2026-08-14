// ─── Authorization boundaries ─────────────────────────────────────────────────
// The rule under test: a provider can reach their own data and nothing else.
//
// Every case here uses two real accounts and a real database, because an
// ownership bug is exactly the kind that unit tests with mocked repositories
// miss — the query looks correct in isolation and is simply missing a userId.

import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { app, giveNiche, registerUser, request, seedLead } from '../helpers/api';
import { disconnect, prisma, resetDatabase } from '../helpers/db';

beforeEach(async () => {
  await resetDatabase();
});

afterAll(async () => {
  await disconnect();
});

/** Two providers, each with their own line of work and one lead. */
async function twoProviders() {
  const alice = await registerUser({ email: 'alice@clientradar.test' });
  const bob = await registerUser({ email: 'bob@clientradar.test' });

  const aliceNiche = await giveNiche(alice.id);
  const bobNiche = await giveNiche(bob.id);

  const aliceLead = await seedLead(alice.id, aliceNiche.id, { name: "Alice's Lead" });
  const bobLead = await seedLead(bob.id, bobNiche.id, { name: "Bob's Lead" });

  return { alice, bob, aliceNiche, bobNiche, aliceLead, bobLead };
}

describe('lead isolation', () => {
  it('shows a provider only their own leads', async () => {
    const { alice } = await twoProviders();

    const response = await request(app)
      .get('/api/leads')
      .set('Cookie', alice.cookies)
      .expect(200);

    const names = response.body.data.items.map((l: { business: { name: string } }) => l.business.name);
    expect(names).toContain("Alice's Lead");
    expect(names).not.toContain("Bob's Lead");
  });

  it("refuses to read another provider's lead by id", async () => {
    const { alice, bobLead } = await twoProviders();

    const response = await request(app)
      .get(`/api/leads/${bobLead.id}`)
      .set('Cookie', alice.cookies)
      .expect(404);

    // 404 rather than 403: confirming the record exists is itself a leak.
    expect(response.body.error.code).toBe('NOT_FOUND');
  });

  it("refuses to change the status of another provider's lead", async () => {
    const { alice, bobLead } = await twoProviders();

    await request(app)
      .patch(`/api/leads/${bobLead.id}/status`)
      .set('Cookie', alice.cookies)
      .send({ status: 'saved' })
      .expect(404);

    // And the record is genuinely untouched, not merely reported as refused.
    const unchanged = await prisma.lead.findUnique({ where: { id: bobLead.id } });
    expect(unchanged?.status).toBe('new');
  });
});

describe('niche isolation', () => {
  it("does not list another provider's lines of work", async () => {
    const { alice } = await twoProviders();

    const response = await request(app)
      .get('/api/niches')
      .set('Cookie', alice.cookies)
      .expect(200);

    expect(response.body.data.niches).toHaveLength(1);
    expect(response.body.data.niches[0].userId).toBeUndefined();
  });

  it("refuses to activate another provider's line of work", async () => {
    const { alice, bobNiche } = await twoProviders();

    await request(app)
      .post(`/api/niches/${bobNiche.id}/activate`)
      .set('Cookie', alice.cookies)
      .expect(404);
  });

  it("refuses to delete another provider's line of work", async () => {
    const { alice, bobNiche } = await twoProviders();

    await request(app)
      .delete(`/api/niches/${bobNiche.id}`)
      .set('Cookie', alice.cookies)
      .expect(404);

    expect(await prisma.providerNiche.findUnique({ where: { id: bobNiche.id } })).not.toBeNull();
  });
});

describe('unauthenticated access', () => {
  const protectedRoutes: [string, string][] = [
    ['get', '/api/auth/me'],
    ['get', '/api/leads'],
    ['get', '/api/niches'],
    ['get', '/api/profile'],
    ['post', '/api/leads/discover'],
    ['post', '/api/ai/parse-provider-profile'],
  ];

  it.each(protectedRoutes)('rejects %s %s without a session', async (method, route) => {
    const response = await (request(app) as never as Record<string, (r: string) => request.Test>)[
      method
    ](route);

    expect(response.status).toBe(401);
  });
});

describe('admin area', () => {
  it('is hidden from an ordinary provider', async () => {
    const alice = await registerUser({ email: 'alice@clientradar.test' });

    // 404, not 403 — an ordinary account should not learn the area exists.
    await request(app).get('/api/admin/users').set('Cookie', alice.cookies).expect(404);
  });

  it('rejects an unauthenticated request before the admin check', async () => {
    await request(app).get('/api/admin/users').expect(401);
  });

  it('admits an account on the configured allow-list', async () => {
    // tests/setup.ts sets ADMIN_EMAILS to this address.
    const admin = await registerUser({ email: 'admin@clientradar.test' });

    await request(app).get('/api/admin/users').set('Cookie', admin.cookies).expect(200);
  });

  it('never returns password hashes in the admin user list', async () => {
    const admin = await registerUser({ email: 'admin@clientradar.test' });
    await registerUser({ email: 'someone@clientradar.test' });

    const response = await request(app)
      .get('/api/admin/users')
      .set('Cookie', admin.cookies)
      .expect(200);

    expect(JSON.stringify(response.body)).not.toMatch(/passwordHash|\$2[aby]\$/);
  });
});

describe('mass assignment', () => {
  it('ignores a role field supplied at registration', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Sneaky',
        email: 'sneaky@clientradar.test',
        password: 'a-good-password',
        confirmPassword: 'a-good-password',
        role: 'ADMIN',
      })
      .expect(201);

    const stored = await prisma.user.findUnique({ where: { email: 'sneaky@clientradar.test' } });
    expect(stored?.role).toBe('PROVIDER');
  });

  it('does not let a crafted userId reassign a lead', async () => {
    const { alice, bob, aliceLead } = await twoProviders();

    await request(app)
      .patch(`/api/leads/${aliceLead.id}/status`)
      .set('Cookie', alice.cookies)
      .send({ status: 'saved', userId: bob.id })
      .expect(200);

    const unchanged = await prisma.lead.findUnique({ where: { id: aliceLead.id } });
    expect(unchanged?.userId).toBe(alice.id);
  });
});

describe('invalid identifiers', () => {
  it('returns 404 for a lead id that does not exist', async () => {
    const alice = await registerUser();

    await request(app)
      .get('/api/leads/does-not-exist')
      .set('Cookie', alice.cookies)
      .expect(404);
  });

  it('rejects an unknown status value with 400', async () => {
    const alice = await registerUser();
    const niche = await giveNiche(alice.id);
    const lead = await seedLead(alice.id, niche.id);

    await request(app)
      .patch(`/api/leads/${lead.id}/status`)
      .set('Cookie', alice.cookies)
      .send({ status: 'not_a_real_status' })
      .expect(400);
  });
});
