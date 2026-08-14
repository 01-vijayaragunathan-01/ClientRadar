// ─── Leads controller ─────────────────────────────────────────────────────────

import type { Request, Response } from 'express';
import { sendSuccess } from '../utils/http';
import { notFound, unauthenticated } from '../utils/errors';
import {
  discoverLeads,
  getLead,
  listLeads,
  updateLeadStatus,
} from '../services/leads.service';
import {
  discoverSchema,
  listLeadsSchema,
  updateStatusSchema,
} from '../validators/leads.validators';

function requireUserId(req: Request): string {
  const userId = req.auth?.userId;
  if (!userId) throw unauthenticated();
  return userId;
}

export async function discover(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const input = discoverSchema.parse(req.body);

  // The service returns exactly the leads it created, so the response can never
  // echo back results from an earlier search.
  const { summary, leads } = await discoverLeads({ userId, ...input });

  sendSuccess(res, { summary, leads }, 201);
}

export async function list(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const filters = listLeadsSchema.parse(req.query);

  sendSuccess(res, await listLeads(userId, filters));
}

export async function detail(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const lead = await getLead(userId, req.params.id);

  if (!lead) throw notFound('That lead does not exist, or it belongs to another account.');

  sendSuccess(res, { lead });
}

export async function updateStatus(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const { status } = updateStatusSchema.parse(req.body);

  const lead = await updateLeadStatus(userId, req.params.id, status);
  if (!lead) throw notFound('That lead does not exist, or it belongs to another account.');

  sendSuccess(res, { lead });
}
