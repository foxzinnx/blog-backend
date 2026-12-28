import z from "zod";

export const POST_STATUS = ["DRAFT", "PUBLISHED", "ARCHIVED"] as const;

export const createPostSchema = z.object({
    content: z
        .string('Conteúdo é obrigatório')
        .trim()
        .min(1, 'Conteúdo é obrigatório')
        .max(280, 'O conteúdo deve ter no máximo 280 caracteres'),
    status: z.enum(POST_STATUS).default('DRAFT')
});

export const updatePostSchema = z
    .object({
        content: z
            .string()
            .trim()
            .min(1, 'Conteúdo é obrigatório')
            .max(60, 'O conteúdo deve ter no máximo 280 caracteres')
            .optional(),
        status: z.enum(POST_STATUS).optional()
    })
    .refine(
        (data) => data.content !== undefined || data.status !== undefined,
        { message: 'Informe ao menos um campo para atualizar' }
    );

export type CreatePostBodyInput = z.infer<typeof createPostSchema>;
export type UpdatePostBodyInput = z.infer<typeof updatePostSchema>;