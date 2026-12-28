import z from "zod";

const slugSchema = z
    .string('Nome de usuário é obrigatório')
    .trim()
    .toLowerCase()
    .min(3)
    .max(50)

export const createUserSchema = z.object({
    name: z.string('Nome é obrigatório').min(3).max(70),
    slug: slugSchema,
    bio: z.string().trim().max(160).optional(),
    email: z.email('Email é obrigatório'),
    password: z.string().min(8, 'Senha deve ter no mínimo 8 caracteres'),
});

export const authenticateUserSchema = z.object({
    email: z.email('Email é obrigatório'),
    password: z.string().min(1, 'Senha é obrigatória')
});

export const updateUserSchema = createUserSchema
    .pick({ name: true, slug: true, bio: true, email: true })
    .partial()
    .refine((data) => Object.values(data).some((v) => v !== undefined), {
        message: 'Informe ao menos um campo para atualizar'
    })

export type CreateUserBodyInput = z.infer<typeof createUserSchema>;
export type AuthenticateUserBodyInput = z.infer<typeof authenticateUserSchema>;
export type UpdateUserBodyInput = z.infer<typeof updateUserSchema>;