import { z } from "zod";

const refreshTokenSchema = z
    .string("Refresh token é obrigatório")
    .trim()
    .min(1, "Refresh token é obrigatório");

export const refreshSessionSchema = z.object({
    refreshToken: refreshTokenSchema,
});

export const logoutSchema = z.object({
    refreshToken: refreshTokenSchema,
});

export type RefreshSessionBodyInput = z.infer<typeof refreshSessionSchema>;
export type LogoutBodyInput = z.infer<typeof logoutSchema>;
