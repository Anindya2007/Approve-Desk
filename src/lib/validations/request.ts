import { z } from "zod";

export const uuidSchema = z.string().uuid("Invalid request ID.");

export const createRequestSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Title must be at least 3 characters.")
    .max(150, "Title must be 150 characters or fewer."),
  description: z
    .string()
    .trim()
    .min(5, "Description must be at least 5 characters.")
    .max(2000, "Description must be 2000 characters or fewer."),
});

export const transitionRequestSchema = z
  .object({
    status: z.enum(["SUBMITTED", "APPROVED", "REJECTED", "CANCELLED"]),
    reviewDescription: z
      .string()
      .trim()
      .max(2000, "Review description must be 2000 characters or fewer.")
      .optional(),
  })
  .superRefine((data, ctx) => {
    // Reviewers and admins must explain why a request was approved or rejected.
    if (data.status === "APPROVED" || data.status === "REJECTED") {
      if (!data.reviewDescription || data.reviewDescription.length < 3) {
        ctx.addIssue({
          code: "custom",
          path: ["reviewDescription"],
          message:
            "Review description is required (at least 3 characters) when approving or rejecting.",
        });
      }
    }
  });

export type CreateRequestInput = z.infer<typeof createRequestSchema>;
