import { Comment } from "@/domain/entities/comment.entity.js";
import type { CommentRepository } from "@/domain/repositories/comment.repository.js";
import type { AuthorData } from "@/domain/types/author.type.js";
import type { UniqueEntityId } from "@/domain/value-objects/unique-entity-id.vo.js";
import { CommentMapper } from "../mappers/comment.mapper.js";
import { prisma } from "../prisma.js";

const authorSelect = {
    id: true,
    name: true,
    slug: true,
    bio: true
} as const;

export class PrismaCommentRepository implements CommentRepository {
    async create(comment: Comment): Promise<void> {
        const data = CommentMapper.toPrisma(comment);

        await prisma.comment.create({ data });
    }

    async findById(id: UniqueEntityId): Promise<{ comment: Comment; author: AuthorData; } | null> {
        const row = await prisma.comment.findUnique({
            where: { id: id.value },
            include: {
                author: {
                    select: authorSelect
                }
            }
        });

        if (!row || !row.author) return null;

        return {
            comment: CommentMapper.toDomain(row),
            author: {
                id: row.author.id,
                name: row.author.name,
                slug: row.author.slug,
                bio: row.author.bio
            }
        }
    }

    async findAllCommentsByPostId(postId: UniqueEntityId): Promise<{ comment: Comment; author: AuthorData; }[]> {
        const rows = await prisma.comment.findMany({
            where: { postId: postId.value },
            include: {
                author: {
                    select: authorSelect
                }
            },
            orderBy: {
                createdAt: 'desc'
            }
        });

        return rows.map((row) => ({
            comment: CommentMapper.toDomain(row),
            author: {
                id: row.author.id,
                name: row.author.name,
                slug: row.author.slug,
                bio: row.author.bio
            }
        }));
    }

    async save(comment: Comment): Promise<void> {
        const data = CommentMapper.toPrisma(comment);

        await prisma.comment.update({
            where: { id: data.id },
            data
        });
    }

    async delete(id: UniqueEntityId): Promise<void> {
        await prisma.comment.delete({ where: { id: id.value } });
    }
}