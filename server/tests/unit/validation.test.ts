// ─── Input validation ─────────────────────────────────────────────────────────
// These are the rules the server enforces regardless of what the browser did.
// Front-end validation is a convenience; a request can always be made with curl,
// so every rule that matters is asserted here against the real schemas.

import { describe, expect, it } from 'vitest';
import { loginSchema, registerSchema } from '../../src/validators/auth.validators';
import { discoverSchema, updateStatusSchema } from '../../src/validators/leads.validators';

const validRegistration = {
  name: 'Test Provider',
  email: 'provider@example.com',
  password: 'a-good-password',
  confirmPassword: 'a-good-password',
};

describe('registration — invalid input is rejected', () => {
  it('rejects a malformed email', () => {
    const result = registerSchema.safeParse({ ...validRegistration, email: 'not-an-email' });
    expect(result.success).toBe(false);
  });

  it('rejects an empty email', () => {
    expect(registerSchema.safeParse({ ...validRegistration, email: '' }).success).toBe(false);
  });

  it('rejects a password under 8 characters', () => {
    const result = registerSchema.safeParse({
      ...validRegistration,
      password: 'short',
      confirmPassword: 'short',
    });
    expect(result.success).toBe(false);
  });

  it('rejects mismatched passwords and says which field is wrong', () => {
    const result = registerSchema.safeParse({
      ...validRegistration,
      confirmPassword: 'a-different-password',
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].path).toEqual(['confirmPassword']);
      expect(result.error.issues[0].message).toMatch(/do not match/i);
    }
  });

  it('rejects a one-character name', () => {
    expect(registerSchema.safeParse({ ...validRegistration, name: 'A' }).success).toBe(false);
  });

  it('rejects a password over 72 bytes, which bcrypt would silently truncate', () => {
    const long = 'x'.repeat(73);
    const result = registerSchema.safeParse({
      ...validRegistration,
      password: long,
      confirmPassword: long,
    });
    expect(result.success).toBe(false);
  });


  it('accepts an empty professionalType, which is what an untouched dropdown sends', () => {
    // Regression: z.enum().optional() rejected '' because only undefined counts
    // as absent. Anyone who did not pick a profession could not register.
    const result = registerSchema.safeParse({ ...validRegistration, professionalType: '' });
    expect(result.success).toBe(true);
  });

  it('still rejects a professionalType that is not in the list', () => {
    const result = registerSchema.safeParse({ ...validRegistration, professionalType: 'astronaut' });
    expect(result.success).toBe(false);
  });

  it('accepts a valid registration', () => {
    expect(registerSchema.safeParse(validRegistration).success).toBe(true);
  });

  it('normalises the email to lower case and trims it', () => {
    const result = registerSchema.safeParse({
      ...validRegistration,
      email: '  Provider@Example.COM  ',
    });

    expect(result.success).toBe(true);
    if (result.success) expect(result.data.email).toBe('provider@example.com');
  });

  it('ignores an injected role field, so registration cannot self-promote to admin', () => {
    const result = registerSchema.safeParse({ ...validRegistration, role: 'ADMIN' });

    expect(result.success).toBe(true);
    // Mass assignment guard: the schema strips anything it does not name, so a
    // crafted body cannot reach the database.
    if (result.success) expect('role' in result.data).toBe(false);
  });
});

describe('login', () => {
  it('rejects an empty password', () => {
    expect(loginSchema.safeParse({ email: 'a@b.com', password: '' }).success).toBe(false);
  });

  it('rejects a malformed email', () => {
    expect(loginSchema.safeParse({ email: 'nope', password: 'whatever' }).success).toBe(false);
  });
});

describe('discovery request', () => {
  const valid = { area: 'Madurai', category: 'restaurant', count: 10 };

  it('accepts a valid request', () => {
    expect(discoverSchema.safeParse(valid).success).toBe(true);
  });

  it('defaults the region to india when not supplied', () => {
    const result = discoverSchema.safeParse(valid);
    if (result.success) expect(result.data.region).toBe('india');
  });

  it('rejects a count of zero', () => {
    expect(discoverSchema.safeParse({ ...valid, count: 0 }).success).toBe(false);
  });

  it('rejects a negative count', () => {
    expect(discoverSchema.safeParse({ ...valid, count: -5 }).success).toBe(false);
  });

  it('rejects a count above the 50 cap that protects the free upstream APIs', () => {
    expect(discoverSchema.safeParse({ ...valid, count: 51 }).success).toBe(false);
  });

  it('rejects a one-character area', () => {
    expect(discoverSchema.safeParse({ ...valid, area: 'M' }).success).toBe(false);
  });

  it('rejects an unknown region', () => {
    expect(discoverSchema.safeParse({ ...valid, region: 'mars' }).success).toBe(false);
  });

  it('accepts free-text for the audience, which the server resolves later', () => {
    const result = discoverSchema.safeParse({ ...valid, category: 'small youtubers' });
    expect(result.success).toBe(true);
  });
});

describe('lead status', () => {
  it('accepts a known status', () => {
    expect(updateStatusSchema.safeParse({ status: 'saved' }).success).toBe(true);
  });

  it('rejects an invented status', () => {
    expect(updateStatusSchema.safeParse({ status: 'definitely_not_a_status' }).success).toBe(false);
  });
});
