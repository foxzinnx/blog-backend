import type { UpdatePostInputDTO } from "@/application/dtos/post.dto.js";
import { UpdatePostUseCase } from "@/application/use-cases/post/update-post.use-case.js";
import { Post } from "@/domain/entities/post.entity.js";
import { User } from "@/domain/entities/user.entity.js";
import { PostStatus } from "@/domain/enums/post-status.enum.js";
import { NotFoundError } from "@/domain/errors/not-found.error.js";
import { UnauthorizedError } from "@/domain/errors/unauthorized.error.js";
import type { AuthorData } from "@/domain/types/author.type.js";
import { Content } from "@/domain/value-objects/content.vo.js";
import { Email } from "@/domain/value-objects/email.vo.js";
import { Name } from "@/domain/value-objects/name.vo.js";
import { Slug } from "@/domain/value-objects/slug.vo.js";
import { UniqueEntityId } from "@/domain/value-objects/unique-entity-id.vo.js";
import { InMemoryPostRepository } from "tests/repositories/in-memory-post.repository.js";
import type { InMemoryUserRepository } from "tests/repositories/in-memory-user.repository.js";
import { beforeEach, describe, expect, it } from "vitest";

let postRepository: InMemoryPostRepository;
let sut: UpdatePostUseCase;

function makeUser(
    overrides: Partial<{
        name: string;
        email: string;
        slug: string;
    }> = {}
){
    return User.create({
        name: Name.create(overrides.name ?? 'Bryan Gomes'),
        email: Email.create(overrides.email ?? 'teste@gmail.com'),
        passwordHash: 'hashed-password',
        slug: Slug.create(overrides.slug ?? 'bryangomes')
    });
}

function makeAuthorData(user: User): AuthorData {
    return {
        id: user.id.value,
        name: user.name.value,
        slug: user.slug.value,
        bio: null
    }
}

function makePost(authorId: UniqueEntityId, content = 'Conteúdo original'){
    return Post.create({
        authorId,
        content: Content.create(content),
        status: PostStatus.DRAFT
    });
}

function makeInput(
    overrides: Partial<UpdatePostInputDTO> = {}
): UpdatePostInputDTO {
    return {
        postId: overrides.postId ?? new UniqueEntityId().value,
        authorId: overrides.authorId ?? new UniqueEntityId().value,
        content: overrides.content!,
        status: overrides.status!
    }
}

describe('UpdatePostUseCase', () => {
    beforeEach(() => {
        postRepository = new InMemoryPostRepository();
        sut = new UpdatePostUseCase(postRepository);
    });

    it('should update the post content when the author is the owner', async () => {
        const user = makeUser();
        const post = makePost(user.id, 'Conteúdo antigo');

        postRepository.posts.push(post);
        postRepository.authors.push(makeAuthorData(user));

        const input = makeInput({
            postId: post.id.value,
            authorId: user.id.value,
            content: 'Conteúdo atualizado'
        });

        const result = await sut.execute(input);

        expect(result.content).toBe('Conteúdo atualizado');
        expect(result.author.id).toBe(user.id.value);
        expect(result.author.name).toBe(user.name.value);

        const found = await postRepository.findById(post.id);
        expect(found?.post.content.value).toBe('Conteúdo atualizado');
    });

    it('should update the post status when the author is the owner', async () => {
        const user = makeUser();
        const post = makePost(user.id);

        postRepository.posts.push(post);
        postRepository.authors.push(makeAuthorData(user));

        const input = makeInput({
            postId: post.id.value,
            authorId: user.id.value,
            status: PostStatus.PUBLISHED
        });

        const result = await sut.execute(input);

        expect(result.status).toBe(PostStatus.PUBLISHED);

        const found = await postRepository.findById(post.id);
        expect(found?.post.status).toBe(PostStatus.PUBLISHED);
    });

    it('should update both content and status', async () => {
        const user = makeUser();
        const post = makePost(user.id, 'Texto antigo');

        postRepository.posts.push(post);
        postRepository.authors.push(makeAuthorData(user));

        const input = makeInput({
            postId: post.id.value,
            authorId: user.id.value,
            content: 'Texto novo',
            status: PostStatus.PUBLISHED
        });

        const result = await sut.execute(input);

        expect(result.content).toBe('Texto novo');
        expect(result.status).toBe(PostStatus.PUBLISHED);
    });

    it('should throw NotFoundError when post does not exist', async () => {
        const input = makeInput({
            postId: new UniqueEntityId().value,
            authorId: new UniqueEntityId().value,
            content: 'Qualquer coisa'
        });

        await expect(sut.execute(input)).rejects.toBeInstanceOf(NotFoundError);
    });

    it('should throw NotFoundError with the correct message', async () => {
        const input = makeInput({
            postId: new UniqueEntityId().value,
            authorId: new UniqueEntityId().value
        });

        await expect(sut.execute(input)).rejects.toThrow('Post');
    });

    it('should throw UnauthorizedError when author is not the owner', async () => {
        const owner = makeUser({ email: 'owner@gmail.com', slug: 'owner' });
        const anotherUser = makeUser({ email: 'outro@gmail.com', slug: 'outro' });
        const post = makePost(owner.id);

        postRepository.posts.push(post);
        postRepository.authors.push(makeAuthorData(owner));

        const input = makeInput({
            postId: post.id.value,
            authorId: anotherUser.id.value,
            content: 'Tentativa de alteração'
        });

        await expect(sut.execute(input)).rejects.toBeInstanceOf(UnauthorizedError);
    });

    it('should not update the post when author is not the owner', async () => {
        const owner = makeUser({ email: 'owner@gmail.com', slug: 'owner' });
        const anotherUser = makeUser({ email: 'outro@gmail.com', slug: 'outro' });
        const post = makePost(owner.id, 'Conteúdo original');

        postRepository.posts.push(post);
        postRepository.authors.push(makeAuthorData(owner));

        const input = makeInput({
            postId: post.id.value,
            authorId: anotherUser.id.value,
            content: 'Conteúdo q não deve ser salvo'
        });

        await expect(sut.execute(input)).rejects.toThrow();

        const found = await postRepository.findById(post.id);
        expect(found?.post.content.value).toBe('Conteúdo original');
    });

    it('should return the author data correctly', async () => {
        const user = makeUser({ name: 'João Silva', slug: 'joasilva' });
        const post = makePost(user.id);

        postRepository.posts.push(post);
        postRepository.authors.push(makeAuthorData(user));

        const input = makeInput({
            postId: post.id.value,
            authorId: user.id.value,
            content: 'Novo conteúdo'
        });

        const result = await sut.execute(input);

        expect(result.author).toEqual({
            id: user.id.value,
            name: 'João Silva',
            slug: 'joasilva',
            bio: null
        });
    });
})