
import { z } from "zod";

export const institutionSchema = z.object({
    name: z
        .string()
        .trim()
        .min(3, "Institution name must be at least 3 characters.")
        .max(150, "Institution name is too long."),

    code: z
        .string()
        .trim()
        .min(2, "Institution code must be at least 2 characters.")
        .max(20, "Institution code cannot exceed 20 characters.")
        .regex(
            /^[A-Za-z0-9_-]+$/,
            "Use only letters, numbers, hyphens and underscores."
        ),

    type: z.enum([
        "UNIVERSITY",
        "TECHNICAL_UNIVERSITY",
        "UNIVERSITY_COLLEGE",
        "COLLEGE_OF_EDUCATION",
        "PROFESSIONAL_INSTITUTION",
        "OTHER",
    ]),

    email: z.union([
        z.email("Enter a valid email address."),
        z.literal(""),
    ]).optional(),

    phone: z.string().trim().max(30).optional(),

    website: z.union([
        z.url("Enter a valid website URL."),
        z.literal(""),
    ]).optional(),

    address: z.string().trim().max(255).optional(),

    country: z
        .string()
        .trim()
        .min(2, "Country is required.")
        .max(100)
        .default("Ghana"),
});

export type InstitutionInput = z.infer<
    typeof institutionSchema
>;
