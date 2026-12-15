import { DeleteCommentUseCase } from "@/application/use-cases/comment/delete-comment.use-case.js";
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
import { InMemoryUserRepository } from "tests/repositories/in-memory-user.repository.js";
import { beforeEach, describe, expect, it } from "vitest";

let commentRepository: InMemoryCommentRepository;
let userRepository: InMemoryUserRepository;
let sut: DeleteCommentUseCase;
 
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
 
async function seedUser(overrides: Parameters<typeof makeUser>[0] = {}){
    const user = makeUser(overrides);
    await userRepository.create(user);
    commentRepository.addAuthor(makeAuthorData(user));
    return user;
}

describe('DeleteCommentUseCase', () => {
    beforeEach(() => {
        commentRepository = new InMemoryCommentRepository();
        userRepository = new InMemoryUserRepository();
        sut = new DeleteCommentUseCase(commentRepository, userRepository);
    });

    it('should delete the comment when the user is the author', async () => {
        const user = await seedUser();
        const comment = makeComment({ authorId: user.id });
        await commentRepository.create(comment);
 
        await sut.execute({
            authorId: user.id.value,
            commentId: comment.id.value
        });
 
        expect(commentRepository.comments).toHaveLength(0);
    });
 
    it('should delete only the requested comment', async () => {
        const user = await seedUser();
        const target = makeComment({ authorId: user.id, content: 'Para deletar' });
        const other = makeComment({ authorId: user.id, content: 'Para manter' });
        await commentRepository.create(target);
        await commentRepository.create(other);
 
        await sut.execute({
            authorId: user.id.value,
            commentId: target.id.value
        });
 
        expect(commentRepository.comments).toHaveLength(1);
        expect(commentRepository.comments[0]?.id.equals(other.id)).toBe(true);
    });
 
    it('should throw NotFoundError when the comment does not exist', async () => {
        const user = await seedUser();
 
        await expect(
            sut.execute({
                authorId: user.id.value,
                commentId: new UniqueEntityId().value
            })
        ).rejects.toBeInstanceOf(NotFoundError);
    });
 
    it('should throw NotFoundError with the correct message when the comment does not exist', async () => {
        const user = await seedUser();
 
        await expect(
            sut.execute({
                authorId: user.id.value,
                commentId: new UniqueEntityId().value
            })
        ).rejects.toThrow('Comentário');
    });
 
    it('should throw NotFoundError when the user does not exist', async () => {
        const user = await seedUser();
        const comment = makeComment({ authorId: user.id });
        await commentRepository.create(comment);
 
        await expect(
            sut.execute({
                authorId: new UniqueEntityId().value,
                commentId: comment.id.value
            })
        ).rejects.toBeInstanceOf(NotFoundError);
    });
 
    it('should throw NotFoundError with the correct message when the user does not exist', async () => {
        const user = await seedUser();
        const comment = makeComment({ authorId: user.id });
        await commentRepository.create(comment);
 
        await expect(
            sut.execute({
                authorId: new UniqueEntityId().value,
                commentId: comment.id.value
            })
        ).rejects.toThrow('Usuário');
    });
 
    it('should throw UnauthorizedError when the user is not the author', async () => {
        const author = await seedUser();
        const otherUser = await seedUser({
            name: 'Ana Silva',
            email: 'ana@gmail.com',
            slug: 'anasilva'
        });
        const comment = makeComment({ authorId: author.id });
        await commentRepository.create(comment);
 
        await expect(
            sut.execute({
                authorId: otherUser.id.value,
                commentId: comment.id.value
            })
        ).rejects.toBeInstanceOf(UnauthorizedError);
    });
 
    it('should not delete the comment when the user is not the author', async () => {
        const author = await seedUser();
        const otherUser = await seedUser({
            name: 'Ana Silva',
            email: 'ana@gmail.com',
            slug: 'anasilva'
        });
        const comment = makeComment({ authorId: author.id });
        await commentRepository.create(comment);
 
        await expect(
            sut.execute({
                authorId: otherUser.id.value,
                commentId: comment.id.value
            })
        ).rejects.toThrow();
 
        expect(commentRepository.comments).toHaveLength(1);
    });
})