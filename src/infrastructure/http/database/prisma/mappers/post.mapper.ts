import { Post } from "@/domain/entities/post.entity.js";
import type { PostStatus } from "@/domain/enums/post-status.enum.js";
import { Content } from "@/domain/value-objects/content.vo.js";
import { UniqueEntityId } from "@/domain/value-objects/unique-entity-id.vo.js";
import type { Post as PrismaPost } from "@/generated/prisma/client.js";

export class PostMapper {
    static toDomain(raw: PrismaPost): Post {
        return Post.reconstitute(
            {
                authorId: new UniqueEntityId(raw.authorId),
                content: Content.create(raw.content),
                status: raw.status as PostStatus,
                publishedAt: raw.publishedAt ?? null,
                createdAt: raw.createdAt,
                updatedAt: raw.updatedAt
            },
            new UniqueEntityId(raw.id)
        )
    }

    static toPrisma(post: Post) {
        return {
            id: post.id.value,
            authorId: post.authorId.value,
            content: post.content.value,
            status: post.status as PostStatus,
            publishedAt: post.publishedAt ?? null,
            createdAt: post.createdAt,
            updatedAt: post.updatedAt
        }
    }
}