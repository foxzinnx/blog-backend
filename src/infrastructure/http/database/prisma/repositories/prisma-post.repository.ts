import type { Post } from "@/domain/entities/post.entity.js";
import type { PostRepository } from "@/domain/repositories/post.repository.js";
import type { AuthorData } from "@/domain/types/author.type.js";
import type { UniqueEntityId } from "@/domain/value-objects/unique-entity-id.vo.js";
import { PostMapper } from "../mappers/post.mapper.js";
import { prisma } from "../prisma.js";

const authorSelect = {
    id: true,
    name: true,
    slug: true,
    bio: true
} as const;

export class PrismaPostRepository implements PostRepository {
    async create(post: Post): Promise<void> {
        const data = PostMapper.toPrisma(post);

        await prisma.post.create({ data });
    }

    async findById(id: UniqueEntityId): Promise<{ post: Post; author: AuthorData; } | null> {
        const raw = await prisma.post.findUnique({
            where: { id: id.value },
            include: {
                author: {
                    select: authorSelect
                }
            }
        });

        if (!raw || !raw.author) return null;

        return {
            post: PostMapper.toDomain(raw),
            author: {
                id: raw.author.id,
                name: raw.author.name,
                slug: raw.author.slug,
                bio: raw.author.bio
            }
        }
    }

    async findAll(): Promise<{ post: Post; author: AuthorData; }[]> {
        const rows = await prisma.post.findMany({
            include: {
                author: {
                    select: authorSelect
                }
            },
            orderBy: {
                createdAt: 'desc'
            }
        });

        return rows.map((raw) => ({
            post: PostMapper.toDomain(raw),
            author: {
                id: raw.author.id,
                name: raw.author.name,
                slug: raw.author.slug,
                bio: raw.author.bio
            }
        }));
    }

    async save(post: Post): Promise<void> {
        const data = PostMapper.toPrisma(post);

        await prisma.post.update({
            where: { id: data.id },
            data
        })
    }

    async delete(id: UniqueEntityId): Promise<void> {
        await prisma.post.delete({ where: { id: id.value } });
    }
}