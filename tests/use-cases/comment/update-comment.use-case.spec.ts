import { UpdateCommentUseCase } from "@/application/use-cases/comment/update-comment.use-case.js";
import { Comment } from "@/domain/entities/comment.entity.js";
import { User } from "@/domain/entities/user.entity.js";
import { NotFoundError } from "@/domain/errors/not-found.error.js";
import { UnauthorizedError } from "@/domain/errors/unauthorized.error.js";
import type { AuthorData } from "@/domain/types/author.type.js";
import { Content } from "@/domain/value-objects/content.vo.js";
import { Email } from "@/domain/value-objects/email.vo.js";
import { Name } from "@/domain/value-objects/name.vo.js";
import { Slug } from "@/domain/value-objects/slug.vo.js";
import { UniqueEntityId } from "@/domain/value-objects/unique-entity-id.vo.js";
import { InMemoryCommentRepository } from "tests/repositories/in-memory-comment.repository.js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

let commentRepository: InMemoryCommentRepository;
let sut: UpdateCommentUseCase;
 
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
 
async function seedComment(content = 'Conteúdo original'){
    const user = makeUser();
    commentRepository.addAuthor(makeAuthorData(user));
 
    const comment = makeComment({ authorId: user.id, content });
    await commentRepository.create(comment);
 
    return { user, comment };
}

describe('UpdateCommentUseCase', () => {
    beforeEach(() => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date('2026-01-01T10:00:00.000Z'));

        commentRepository = new InMemoryCommentRepository();
        sut = new UpdateCommentUseCase(commentRepository);
    });

    afterEach(() => {
        vi.useRealTimers();
    })

    it('should update the comment content', async () => {
        const { user, comment } = await seedComment();

        const result = await sut.execute({
            authorId: user.id.value,
            commentId: comment.id.value,
            content: 'Comentario atualizado'
        });

        expect(result.content).toBe('Comentario atualizado')
    });

    it('should persist the updated comment', async () => {
        const { user, comment } = await seedComment();

        const result = await sut.execute({
            authorId: user.id.value,
            commentId: comment.id.value,
            content: 'Comentario atualizado'
        });

        const found = await commentRepository.findById(comment.id);

        expect(found?.comment.content.value).toBe('Comentario atualizado');
    });

    it('should return the author data in result', async () => {
        const { user, comment } = await seedComment();

        const result = await sut.execute({
            authorId: user.id.value,
            commentId: comment.id.value,
            content: 'Comentario atualizado'
        });

        expect(result.authorId).toBe(user.id.value);
        expect(result.author).toEqual({
            id: user.id.value,
            name: user.name.value,
            slug: user.slug.value,
            bio: user.bio?.value ?? null
        });
    });

    it('should update updatedAt and keep createdAt', async () => {
        const { user, comment } = await seedComment();
        const createdAt = comment.createdAt;

        vi.setSystemTime(new Date('2026-01-01T11:00:00.000Z'));

        const result = await sut.execute({
            authorId: user.id.value,
            commentId: comment.id.value,
            content: 'Comentario atualizado'
        });

        expect(result.createdAt).toEqual(createdAt);
        expect(result.updatedAt).toEqual(new Date('2026-01-01T11:00:00.000Z'));
        expect(result.updatedAt.getTime()).toBeGreaterThan(result.createdAt.getTime());
    });

    it('should keep the content when no content is provided', async () => {
        const { user, comment } = await seedComment('Conteúdo original');
 
        const result = await sut.execute({
            authorId: user.id.value,
            commentId: comment.id.value
        });
 
        expect(result.content).toBe('Conteúdo original');
        expect(result.updatedAt).toEqual(result.createdAt);
    });
 
    it('should throw NotFoundError when the comment does not exist', async () => {
        await expect(
            sut.execute({
                authorId: new UniqueEntityId().value,
                commentId: new UniqueEntityId().value,
                content: 'Novo conteúdo'
            })
        ).rejects.toBeInstanceOf(NotFoundError);
    });
 
    it('should throw NotFoundError with the correct message', async () => {
        await expect(
            sut.execute({
                authorId: new UniqueEntityId().value,
                commentId: new UniqueEntityId().value,
                content: 'Novo conteúdo'
            })
        ).rejects.toThrow('Comentário');
    });
 
    it('should throw UnauthorizedError when the user is not the author', async () => {
        const { comment } = await seedComment();
 
        await expect(
            sut.execute({
                authorId: new UniqueEntityId().value,
                commentId: comment.id.value,
                content: 'Tentativa de edição'
            })
        ).rejects.toBeInstanceOf(UnauthorizedError);
    });
 
    it('should not change the comment when the user is not the author', async () => {
        const { comment } = await seedComment('Conteúdo original');
 
        await expect(
            sut.execute({
                authorId: new UniqueEntityId().value,
                commentId: comment.id.value,
                content: 'Tentativa de edição'
            })
        ).rejects.toThrow();
 
        const found = await commentRepository.findById(comment.id);
 
        expect(found?.comment.content.value).toBe('Conteúdo original');
    });
 
    it('should not change the comment when the new content is invalid', async () => {
        const { user, comment } = await seedComment('Conteúdo original');
 
        await expect(
            sut.execute({
                authorId: user.id.value,
                commentId: comment.id.value,
                content: '   '
            })
        ).rejects.toThrow();
 
        const found = await commentRepository.findById(comment.id);
 
        expect(found?.comment.content.value).toBe('Conteúdo original');
    });
})