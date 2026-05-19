import { z } from 'zod';

export interface UserProfile {
  id: string;
  email: string;
  displayName: string | null;
  notifEmail: string | null;
  notifPhone: string | null;
  emailEnabled: boolean;
  smsEnabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export const profilePatchSchema = z.object({
  displayName: z.string().trim().max(80).nullable().optional(),
  notifEmail: z.string().trim().email().nullable().optional(),
  notifPhone: z.string().trim().max(32).nullable().optional(),
  emailEnabled: z.boolean().optional(),
  smsEnabled: z.boolean().optional(),
});

export type ProfilePatch = z.infer<typeof profilePatchSchema>;
