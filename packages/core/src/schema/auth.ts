import { z } from "zod";

export const credentialsSchema = z.object({
  email: z.email("Enter a valid email address."),
  password: z.string().min(6, "Password must be at least 6 characters."),
});

export type Credentials = z.infer<typeof credentialsSchema>;

// Forgot-password request (email only).
export const emailSchema = z.object({
  email: z.email("Enter a valid email address."),
});

// Setting a new password from a recovery session.
export const resetPasswordSchema = z
  .object({
    password: z.string().min(6, "Password must be at least 6 characters."),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });
