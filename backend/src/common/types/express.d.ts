import { Request } from 'express';

export interface ClerkSession {
  userId?: string;
  sub?: string;
  id?: string;
  user_id?: string;
  email?: string;
  primaryEmailAddress?: {
    emailAddress: string;
  };
  emailAddresses?: Array<{ emailAddress: string }>;
  [key: string]: unknown;
}

export interface AuthenticatedUser {
  id: string;
  email?: string;
  primaryEmailAddress?: {
    emailAddress: string;
  };
  emailAddresses?: Array<{ emailAddress: string }>;
  [key: string]: unknown;
}

declare module 'express' {
  interface Request {
    user?: AuthenticatedUser;
    organizationId?: string;
  }
}
