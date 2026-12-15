import { GetCommentByIdUseCase } from "@/application/use-cases/comment/get-comment-by-id.use-case.js";
import { Comment } from "@/domain/entities/comment.entity.js";
import { User } from "@/domain/entities/user.entity.js";
import { NotFoundError } from "@/domain/errors/not-found.error.js";
import type { AuthorData } from "@/domain/types/author.type.js";
import { Content } from "@/domain/value-objects/content.vo.js";
import { Email } from "@/domain/value-objects/email.vo.js";
import { Name } from "@/domain/value-objects/name.vo.js";
import { Slug } from "@/domain/value-objects/slug.vo.js";
import { UniqueEntityId } from "@/domain/value-objects/unique-entity-id.vo.js";
import { InMemoryCommentRepository } from "tests/repositories/in-memory-comment.repository.js";
import { beforeEach, describe, expect, it } from "vitest";

let commentRepository: InMemoryCommentRepository;
let sut: GetCommentByIdUseCase;
 
function makeUser(
    overrides: Partial<{
        name: string;
        email: string;
        slug: string;
    }> = {}
){
    return User.create({
        name: Name.create(overrides.name ?? 'Bryan Gomes'),
        email: Email.create(overrides.email ?? 'bryan@gmail.com'),
        passwordHash: 'hashed-password',
        slug: Slug.create(overrides.slug ?? 'bryangomes')
    });
}
 
function makeAuthorData(user: User): AuthorData {
    return {
        id: user.id.value,
        name: user.name.value,
        slug: user.slug.value,
        bio: user.bio?.value ?? null
    }
}
 
function makeComment(
    overrides: Partial<{
        authorId: UniqueEntityId;
        postId: UniqueEntityId;
        content: string;
    }> = {}
){
    return Comment.create({
        authorId: overrides.authorId ?? new UniqueEntityId(),
        postId: overrides.postId ?? new UniqueEntityId(),
        content: Content.create(overrides.content ?? 'Conteúdo do comentário')
    });
}

describe('GetCommentByIdUseCase', () => {
    beforeEach(() => {
        commentRepository = new InMemoryCommentRepository();
        sut = new GetCommentByIdUseCase(commentRepository);
    });

    it('should return the comment with author data', async () => {
        const user = makeUser();
        const authorData = makeAuthorData(user);
        commentRepository.addAuthor(authorData);

        const comment = makeComment({
            authorId: user.id,
            content: 'Meu comentario'
        });
        await commentRepository.create(comment);

        const result = await sut.execute(comment.id.value);

        expect(result).toEqual({
            id: comment.id.value,
            postId: comment.postId.value,
            content: 'Meu comentario',
            createdAt: comment.createdAt,
            updatedAt: comment.updatedAt,
            author: {
                id: authorData.id,
                name: authorData.name,
                slug: authorData.slug,
                bio: authorData.bio
            }
        });
    });

    it('should not expose authorId at the root of the result', async () => {
        const user = makeUser();
        commentRepository.addAuthor(makeAuthorData(user));
 
        const comment = makeComment({ authorId: user.id });
        await commentRepository.create(comment);
 
        const result = await sut.execute(comment.id.value);
 
        expect(result).not.toHaveProperty('authorId');
    });
 
    it('should throw NotFoundError when the comment does not exist', async () => {
        await expect(
            sut.execute(new UniqueEntityId().value)
        ).rejects.toBeInstanceOf(NotFoundError);
    });
 
    it('should throw NotFoundError with the correct message', async () => {
        await expect(
            sut.execute(new UniqueEntityId().value)
        ).rejects.toThrow('Comentário');
    });
})