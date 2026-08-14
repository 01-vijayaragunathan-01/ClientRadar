// ─── Lead lifecycle ───────────────────────────────────────────────────────────
// Reading, filtering and moving a lead through its status machine.
//
// Leads are seeded rather than discovered: discovery calls OpenStreetMap and
// YouTube, which are slow and return different data on every run. Seeding keeps
// these assertions deterministic while still exercising the real controllers,
// validators and database queries.

import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { app, giveNiche, registerUser, request, seedLead, type TestUser } from '../helpers/api';
import { disconnect, prisma, resetDatabase } from '../helpers/db';

let user: TestUser;
let nicheId: string;

beforeEach(async () => {
  await resetDatabase();
  user = await registerUser();
  nicheId = (await giveNiche(user.id)).id;
});

afterAll(async () => {
  await disconnect();
});

describe('reading leads', () => {
  it('returns an empty, well-formed page when there are none', async () => {
    const response = await request(app).get('/api/leads').set('Cookie', user.cookies).expect(200);

    expect(response.body.data.items).toEqual([]);
    expect(response.body.data.pagination.total).toBe(0);
    // An empty list must still be a list, not null — the UI maps over it.
    expect(Array.isArray(response.body.data.items)).toBe(true);
  });

  it('returns a lead with its score breakdown and reasons intact', async () => {
    const lead = await seedLead(user.id, nicheId);

    const response = await request(app)
      .get(`/api/leads/${lead.id}`)
      .set('Cookie', user.cookies)
      .expect(200);

    const body = response.body.data.lead;
    expect(body.score).toBe(88.5);
    expect(body.breakdown.industryFit).toBe(100);
    expect(body.reasons.length).toBeGreaterThan(0);
    expect(body.detectedNeeds.map((n: { id: string }) => n.id)).toContain('website');
  });

  it('always offers a way to make contact, even with no phone or email', async () => {
    const lead = await seedLead(user.id, nicheId);

    const response = await request(app)
      .get(`/api/leads/${lead.id}`)
      .set('Cookie', user.cookies)
      .expect(200);

    const channels = response.body.data.lead.contactChannels;
    expect(channels.length).toBeGreaterThan(0);
    // The seeded business has neither, so every route should be a lookup.
    expect(response.body.data.lead.hasDirectContact).toBe(false);
    expect(channels.some((c: { direct: boolean }) => c.direct === false)).toBe(true);
  });

  it('ranks higher scores first', async () => {
    await seedLead(user.id, nicheId, { name: 'Lower', score: 60 });
    await seedLead(user.id, nicheId, { name: 'Higher', score: 95 });

    const response = await request(app).get('/api/leads').set('Cookie', user.cookies).expect(200);

    expect(response.body.data.items[0].business.name).toBe('Higher');
  });

  it('filters by minimum score', async () => {
    await seedLead(user.id, nicheId, { name: 'Weak', score: 40 });
    await seedLead(user.id, nicheId, { name: 'Strong', score: 92 });

    const response = await request(app)
      .get('/api/leads?minScore=80')
      .set('Cookie', user.cookies)
      .expect(200);

    expect(response.body.data.items).toHaveLength(1);
    expect(response.body.data.items[0].business.name).toBe('Strong');
  });

  it('paginates', async () => {
    for (let i = 0; i < 5; i += 1) {
      await seedLead(user.id, nicheId, { name: `Lead ${i}`, score: 90 - i });
    }

    const response = await request(app)
      .get('/api/leads?page=1&pageSize=2')
      .set('Cookie', user.cookies)
      .expect(200);

    expect(response.body.data.items).toHaveLength(2);
    expect(response.body.data.pagination.total).toBe(5);
    expect(response.body.data.pagination.totalPages).toBe(3);
  });
});

describe('status machine', () => {
  it('moves new -> saved', async () => {
    const lead = await seedLead(user.id, nicheId);

    const response = await request(app)
      .patch(`/api/leads/${lead.id}/status`)
      .set('Cookie', user.cookies)
      .send({ status: 'saved' })
      .expect(200);

    expect(response.body.data.lead.status).toBe('saved');
  });

  it('walks the full pipeline to converted', async () => {
    const lead = await seedLead(user.id, nicheId);

    for (const status of ['saved', 'contacted', 'interested', 'converted']) {
      await request(app)
        .patch(`/api/leads/${lead.id}/status`)
        .set('Cookie', user.cookies)
        .send({ status })
        .expect(200);
    }

    const final = await prisma.lead.findUnique({ where: { id: lead.id } });
    expect(final?.status).toBe('converted');
  });

  it('refuses an impossible jump from new straight to converted', async () => {
    const lead = await seedLead(user.id, nicheId);

    const response = await request(app)
      .patch(`/api/leads/${lead.id}/status`)
      .set('Cookie', user.cookies)
      .send({ status: 'converted' })
      .expect(400);

    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(response.body.error.message).toMatch(/cannot move/i);
  });

  it('refuses to move backwards out of converted, which is terminal', async () => {
    const lead = await seedLead(user.id, nicheId);

    for (const status of ['saved', 'contacted', 'interested', 'converted']) {
      await request(app)
        .patch(`/api/leads/${lead.id}/status`)
        .set('Cookie', user.cookies)
        .send({ status })
        .expect(200);
    }

    await request(app)
      .patch(`/api/leads/${lead.id}/status`)
      .set('Cookie', user.cookies)
      .send({ status: 'new' })
      .expect(400);
  });

  it('reports which transitions were allowed when it refuses one', async () => {
    const lead = await seedLead(user.id, nicheId);

    const response = await request(app)
      .patch(`/api/leads/${lead.id}/status`)
      .set('Cookie', user.cookies)
      .send({ status: 'interested' })
      .expect(400);

    expect(response.body.error.details.allowed).toContain('saved');
  });

  it('accepts setting the status it already has', async () => {
    const lead = await seedLead(user.id, nicheId);

    await request(app)
      .patch(`/api/leads/${lead.id}/status`)
      .set('Cookie', user.cookies)
      .send({ status: 'new' })
      .expect(200);
  });
});

describe('discovery preconditions', () => {
  it('refuses to search when the provider has no line of work', async () => {
    const fresh = await registerUser();

    const response = await request(app)
      .post('/api/leads/discover')
      .set('Cookie', fresh.cookies)
      .send({ area: 'Madurai', category: 'restaurant', count: 5 })
      .expect(400);

    expect(response.body.error.message).toMatch(/line of work/i);
  });

  it('rejects a malformed search before reaching any external API', async () => {
    await request(app)
      .post('/api/leads/discover')
      .set('Cookie', user.cookies)
      .send({ area: 'M', category: 'restaurant', count: 5 })
      .expect(400);
  });

  it('rejects a lead count above the cap', async () => {
    await request(app)
      .post('/api/leads/discover')
      .set('Cookie', user.cookies)
      .send({ area: 'Madurai', category: 'restaurant', count: 500 })
      .expect(400);
  });
});
