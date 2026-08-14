// Adds the authenticated principal to the request type. Populated only by
// `requireAuth`, so any handler reading it is guaranteed to sit behind it.

declare global {
  namespace Express {
    interface Request {
      auth?: {
        userId: string;
        email: string;
      };
    }
  }
}

export {};
