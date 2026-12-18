import { Comment } from "@/domain/entities/comment.entity.js";
import { Content } from "@/domain/value-objects/content.vo.js";
import { UniqueEntityId } from "@/domain/value-objects/unique-entity-id.vo.js";
import type { Comment as PrismaComment } from "@/generated/prisma/client.js";

export class CommentMapper {
    static toDomain(raw: PrismaComment): Comment {
        return Comment.reconstitute(
            {
                authorId: new UniqueEntityId(raw.authorId),
                postId: new UniqueEntityId(raw.postId),
                content: Content.create(raw.content),
                createdAt: raw.createdAt,
                updatedAt: raw.updatedAt
            },
            new UniqueEntityId(raw.id)
        )
    }

    static toPrisma(comment: Comment) {
        return {
            id: comment.id.value,
            authorId: comment.authorId.value,
            postId: comment.postId.value,
            content: comment.content.value,
            createdAt: comment.createdAt,
            updatedAt: comment.updatedAt
        }
    }
}