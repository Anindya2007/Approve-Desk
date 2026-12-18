import { z } from "zod";

// Admins can assign CREATOR or REVIEWER via the dashboard; ADMIN is never assigned via UI.
export const updateUserRoleSchema = z.object({
  role: z.enum(["CREATOR", "REVIEWER"]),
});

export const updateUserStatusSchema = z.object({
  accountStatus: z.enum(["ACTIVE", "SUSPENDED"]),
});
