import { z } from "zod";
import { LocaleSchema } from "./enums";

const EmailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email("Invalid email address"));

export const RegisterSchema = z.object({
  email: EmailSchema,
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(72, "Password must be at most 72 characters"),
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(80)
    .optional(),
  locale: LocaleSchema.default("EN"),
});

export type RegisterDto = z.infer<typeof RegisterSchema>;

export const LoginSchema = z.object({
  email: EmailSchema,
  password: z.string().min(1, "Password is required"),
});

export type LoginDto = z.infer<typeof LoginSchema>;

export interface AuthUser {
  id: string;
  email: string;
  name: string | null;
  locale: "EN" | "PL";
}

export interface AuthResponse {
  accessToken: string;
  user: AuthUser;
}
