import { CreatePostUseCase } from "@/application/use-cases/post/create-post.use-case.js";
import { User } from "@/domain/entities/user.entity.js";
import { PostStatus } from "@/domain/enums/post-status.enum.js";
import { NotFoundError } from "@/domain/errors/not-found.error.js";
import type { AuthorData } from "@/domain/types/author.type.js";
import { Content } from "@/domain/value-objects/content.vo.js";
import { Email } from "@/domain/value-objects/email.vo.js";
import { Name } from "@/domain/value-objects/name.vo.js";
import { Slug } from "@/domain/value-objects/slug.vo.js";
import { UniqueEntityId } from "@/domain/value-objects/unique-entity-id.vo.js";
import { InMemoryPostRepository } from "tests/repositories/in-memory-post.repository.js";
import { InMemoryUserRepository } from "tests/repositories/in-memory-user.repository.js";
import { beforeEach, describe, expect, it } from "vitest";

let postRepository: InMemoryPostRepository;
let userRepository: InMemoryUserRepository;
let sut: CreatePostUseCase;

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

function makeInput(
    overrides: Partial<{
        authorId: string;
        content: string;
        status: PostStatus;
    }> = {}
){
    return {
        authorId: overrides.authorId ?? new UniqueEntityId().toString(),
        content: overrides.content ?? 'Conteúdo do post',
        status: overrides.status ?? PostStatus.DRAFT
    }
}

describe('CreatePostUseCase', () => {
    beforeEach(() => {
        postRepository = new InMemoryPostRepository();
        userRepository = new InMemoryUserRepository();
        sut = new CreatePostUseCase(postRepository, userRepository);
    });

    it('should create a post when the author exists', async () => {
        const user = makeUser();
        await userRepository.create(user);

        postRepository.authors.push(makeAuthorData(user));

        const input = makeInput({
            authorId: user.id.toString(),
            content: 'Meu primeiro post',
            status: PostStatus.PUBLISHED
        });

        const result = await sut.execute(input);

        expect(result).toEqual(
            expect.objectContaining({
                authorId: user.id.value,
                content: 'Meu primeiro post',
                status: PostStatus.PUBLISHED
            })
        );

        const found = await postRepository.findById(new UniqueEntityId(result.id));

        expect(found).not.toBeNull();
        expect(found?.post.content.value).toBe('Meu primeiro post');
        expect(found?.post.authorId.value).toBe(user.id.value);
        expect(found?.author.id).toBe(user.id.value);
    });

    it('should throw NotFoundError when the author does not exist', async () => {
        const nonExistentAuthorId = new UniqueEntityId().value;

        const input = makeInput({
            authorId: nonExistentAuthorId,
            content: 'Post sem author'
        });

        await expect(sut.execute(input)).rejects.toBeInstanceOf(NotFoundError);
    });

    it('should throw NotFoundError with the correct message', async () => {
        const nonExistentAuthorId = new UniqueEntityId().value;

        await expect(
            sut.execute(makeInput({ authorId: nonExistentAuthorId }))
        ).rejects.toThrow('Usuário');
    });

    it('should create a post with DRAFT status', async () => {
        const user = makeUser();
        await userRepository.create(user);
        postRepository.authors.push(makeAuthorData(user));

        const input = makeInput({
            authorId: user.id.value,
            status: PostStatus.DRAFT
        });

        const result = await sut.execute(input);

        expect(result.status).toBe(PostStatus.DRAFT);
    });

    it('should persist the post correctly', async () => {
        const user = makeUser();
        await userRepository.create(user);
        postRepository.authors.push(makeAuthorData(user));

        const input = makeInput({
            authorId: user.id.value,
            content: 'Conteúdo do post'
        });

        const result = await sut.execute(input);

        const found = await postRepository.findById(new UniqueEntityId(result.id));

        expect(found).not.toBeNull();
        expect(found?.post.content.value).toBe('Conteúdo do post');
        expect(found?.post.authorId.equals(user.id)).toBe(true);
        expect(found?.author.id).toBe(user.id.value);
    });

    it('should not create a post when authorId is invalid', async () => {
        const input = makeInput({
            authorId: new UniqueEntityId().value
        });

        await expect(sut.execute(input)).rejects.toThrow();

        expect(postRepository.posts).toHaveLength(0);
    })
})