// ─── API test helpers ─────────────────────────────────────────────────────────
// Drives the real Express app in-process with supertest: real routing, real
// middleware, real validation, real database. Only the network hop is skipped.

import request from 'supertest';
import type { Express } from 'express';
import { createApp } from '../../src/app';
import { prisma } from '../../src/lib/prisma';

export const app: Express = createApp();

export interface TestUser {
  id: string;
  email: string;
  password: string;
  /** Raw Set-Cookie values, replayed to authenticate later requests. */
  cookies: string[];
}

let counter = 0;

/**
 * Registers a provider through the real endpoint, so the account is created
 * exactly as a user's would be — hashed password, session cookie and all.
 */
export async function registerUser(overrides: Partial<{ email: string; name: string; password: string }> = {}): Promise<TestUser> {
  counter += 1;
  const email = overrides.email ?? `provider-${counter}-${Date.now()}@clientradar.test`;
  const password = overrides.password ?? 'test-password-123';

  const response = await request(app)
    .post('/api/auth/register')
    .send({
      name: overrides.name ?? `Provider ${counter}`,
      email,
      password,
      confirmPassword: password,
    })
    .expect(201);

  return {
    id: response.body.data.user.id,
    email,
    password,
    cookies: extractCookies(response),
  };
}

function extractCookies(response: request.Response): string[] {
  const raw = response.headers['set-cookie'];
  if (!raw) return [];
  return Array.isArray(raw) ? raw : [raw];
}

/** Gives a user a line of work directly, skipping the AI parse step. */
export async function giveNiche(
  userId: string,
  services: string[] = ['website_dev', 'online_menu'],
  targetIndustries: string[] = ['restaurant', 'cafe']
) {
  return prisma.providerNiche.create({
    data: {
      userId,
      name: 'Test line of work',
      description: 'Seeded directly so tests do not depend on a language model.',
      professionalType: 'Web developer',
      services: JSON.stringify(services),
      targetIndustries: JSON.stringify(targetIndustries),
      budgetMin: 20000,
      budgetMax: 60000,
      city: 'Chennai',
      radiusKm: 25,
      isActive: true,
    },
  });
}

/**
 * Seeds a scored lead without touching OpenStreetMap. Discovery calls live
 * third-party APIs that are slow and return different data every run; seeding
 * keeps these tests deterministic while still exercising the real read paths.
 */
export async function seedLead(userId: string, nicheId: string, overrides: { name?: string; score?: number } = {}) {
  const business = await prisma.business.create({
    data: {
      externalId: `osm:node/${Math.floor(Math.random() * 1_000_000_000)}`,
      source: 'openstreetmap',
      name: overrides.name ?? 'Seeded Restaurant',
      category: 'restaurant',
      categoryLabel: 'Restaurants',
      address: '1 Test Street',
      city: 'Chennai',
      country: 'India',
      countryCode: 'in',
      currency: 'INR',
      latitude: 13.0827,
      longitude: 80.2707,
      rawTags: '{}',
    },
  });

  return prisma.lead.create({
    data: {
      userId,
      nicheId,
      businessId: business.id,
      score: overrides.score ?? 88.5,
      industryFit: 100,
      serviceGapFit: 90,
      locationFit: 100,
      budgetFit: 100,
      opportunitySize: 60,
      freshness: 50,
      competition: 90,
      competitionLevel: 'low',
      distanceKm: 0,
      detectedNeeds: JSON.stringify(['website', 'online_ordering']),
      reasons: JSON.stringify(['No official website detected.']),
      services: JSON.stringify(['website_dev']),
      searchArea: 'Chennai',
      searchCategory: 'Restaurants',
    },
    include: { business: true },
  });
}

export { request };
