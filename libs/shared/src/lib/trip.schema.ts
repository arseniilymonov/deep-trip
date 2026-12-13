import z from "zod";
import { ActivityCategorySchema } from "./enums";

export const CreateTripSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(3, "Title must be at least 3 characters")
      .max(120),
    destination: z.string().trim().min(2).max(120),
    startDate: z.coerce.date(),
    endDate: z.coerce.date(),
    budgetLimit: z.number().nonnegative().max(99_999_999.99).optional(),
    currency: z
      .string()
      .trim()
      .toUpperCase()
      .length(3, "Currrency must be a 3-letter ISO code")
      .default("EUR"),
  })
  .refine((data) => data.endDate >= data.startDate, {
    message: "End date cannot be earlier than start date",
    path: ["endDate"],
  });

export type CreateTripDto = z.infer<typeof CreateTripSchema>;

export const UpdateTripSchema = z
  .object({
    title: z.string().trim().min(3).max(120).optional(),
    destination: z.string().trim().min(2).max(120).optional(),
    startDate: z.coerce.date().optional(),
    endDate: z.coerce.date().optional(),
    budgetLimit: z
      .number()
      .nonnegative()
      .max(99_999_999.99)
      .nullable()
      .optional(),
    currency: z.string().trim().toUpperCase().length(3).optional(),
    isPublic: z.boolean().optional(),
  })
  .refine(
    (data) => {
      if (data.startDate && data.endDate) {
        return data.endDate >= data.startDate;
      }
      return true;
    },
    {
      message: "End date cannot be earlier than start date",
      path: ["endDate"],
    },
  );

export type UpdateTripDto = z.infer<typeof UpdateTripSchema>;

export const CreateActivitySchema = z.object({
  title: z.string().trim().min(1).max(150),
  description: z.string().trim().max(1000).optional(),
  category: ActivityCategorySchema.default("OTHER"),
  startTime: z
    .string()
    .regex(/^([01]\d|2[0-3]):([0-5]\d)$/, "Time must be in HH:MM format")
    .optional(),
  cost: z.number().nonnegative().max(99_999_999.99).optional(),
  order: z.number().int().nonnegative().default(0),
});

export type CreateActivityDto = z.infer<typeof CreateActivitySchema>;

export const ReorderActivitySchema = z.object({
  targetDayId: z.string().uuid(),
  newOrder: z.number().int().nonnegative(),
});

export type ReorderActivityDto = z.infer<typeof ReorderActivitySchema>;
