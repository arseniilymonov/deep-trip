import { z } from "zod";

export const LocaleSchema = z.enum(["EN", "PL"]);
export type Locale = z.infer<typeof LocaleSchema>;

export const ActivityCategorySchema = z.enum([
  "TRANSPORT",
  "ACCOMODATION",
  "FOOD",
  "SIGHTSEEING",
  "OTHER",
]);
export type ActivityCategory = z.infer<typeof ActivityCategorySchema>;
