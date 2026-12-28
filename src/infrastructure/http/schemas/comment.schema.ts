import { z } from "zod";

const contentSchema = z
    .string("Conteúdo é obrigatório")
    .trim()
    .min(1, "Comentário não pode ser vazio")
    .max(280, "Comentário deve ter no máximo 280 caracteres");

const entityIdSchema = z.string().trim().min(1, "ID é obrigatório");

export const createCommentSchema = z.object({
    content: contentSchema,
});

export const updateCommentSchema = z.object({
    content: contentSchema,
});

export const postIdParamSchema = z.object({
    postId: entityIdSchema,
});

export const commentIdParamSchema = z.object({
    commentId: entityIdSchema,
});

export type CreateCommentBodyInput = z.infer<typeof createCommentSchema>;
export type UpdateCommentBodyInput = z.infer<typeof updateCommentSchema>;
