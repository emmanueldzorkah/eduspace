import { z } from "zod";

export const invitationRegistrationSchema = z
    .object({
        token: z.string().min(1, "Invitation token is required."),

        firstName: z.string()
            .trim()
            .min(2, "First name must have at least 2 characters.")
            .max(100),

        lastName: z.string()
            .trim()
            .min(2, "Last name must have at least 2 characters.")
            .max(100),

        otherNames: z.string()
            .trim()
            .max(100)
            .optional(),

        password: z.string()
            .min(12, "Password must contain at least 12 characters.")
            .regex(/[A-Z]/, "Include at least one uppercase letter.")
            .regex(/[a-z]/, "Include at least one lowercase letter.")
            .regex(/[0-9]/, "Include at least one number."),

        confirmPassword: z.string(),
    })
    .refine(
        (data) => data.password === data.confirmPassword,
        {
            message: "Passwords do not match.",
            path: ["confirmPassword"],
        }
    );

export type InvitationRegistrationInput = z.infer<
    typeof invitationRegistrationSchema
>;