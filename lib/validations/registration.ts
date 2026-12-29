
import { z } from "zod";

export const registrationSchema = z
    .object({
        // Institution information
        institutionName: z
            .string()
            .trim()
            .min(3, "Institution name must have at least 3 characters.")
            .max(150, "Institution name is too long."),

        institutionType: z.enum([
            "UNIVERSITY",
            "TECHNICAL_UNIVERSITY",
            "UNIVERSITY_COLLEGE",
            "COLLEGE_OF_EDUCATION",
            "PROFESSIONAL_INSTITUTION",
            "OTHER",
        ]),

        institutionEmail: z
            .union([
                z.email("Enter a valid institution email."),
                z.literal(""),
            ])
            .optional(),

        institutionPhone: z.string().trim().max(30).optional(),

        country: z.string().trim().min(2).max(100).default("Ghana"),

        // First administrator information
        firstName: z
            .string()
            .trim()
            .min(2, "First name is required.")
            .max(100),

        lastName: z
            .string()
            .trim()
            .min(2, "Last name is required.")
            .max(100),

        otherNames: z.string().trim().max(100).optional(),

        adminEmail: z.email("Enter a valid administrator email address."),

        adminPhone: z.string().trim().max(30).optional(),

        password: z
            .string()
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

export type RegistrationInput = z.infer<
    typeof registrationSchema
>;
