import { CreateCommentUseCase } from "@/application/use-cases/comment/create-comment.use-case.js";
import { CreatePostUseCase } from "@/application/use-cases/post/create-post.use-case.js";
import { User } from "@/domain/entities/user.entity.js";
import { PostStatus } from "@/domain/enums/post-status.enum.js";
import { NotFoundError } from "@/domain/errors/not-found.error.js";
import type { AuthorData } from "@/domain/types/author.type.js";
import { Email } from "@/domain/value-objects/email.vo.js";
import { Name } from "@/domain/value-objects/name.vo.js";
import { Slug } from "@/domain/value-objects/slug.vo.js";
import { UniqueEntityId } from "@/domain/value-objects/unique-entity-id.vo.js";
import { InMemoryCommentRepository } from "tests/repositories/in-memory-comment.repository.js";
import { InMemoryPostRepository } from "tests/repositories/in-memory-post.repository.js";
import { InMemoryUserRepository } from "tests/repositories/in-memory-user.repository.js";
import { beforeEach, describe, expect, it } from "vitest";

let commentRepository: InMemoryCommentRepository;
let postRepository: InMemoryPostRepository;
let userRepository: InMemoryUserRepository;
let createPostUseCase: CreatePostUseCase;
let sut: CreateCommentUseCase;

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

async function seedUser(overrides: Parameters<typeof makeUser>[0] = {}){
    const user = makeUser(overrides);
    await userRepository.create(user);
    postRepository.authors.push(makeAuthorData(user));
    commentRepository.addAuthor(makeAuthorData(user));
    return user;
}

async function seedPost(authorId: string){
    return createPostUseCase.execute({
        authorId,
        content: 'Conteúdo do post',
        status: PostStatus.PUBLISHED
    });
}

function makeInput(
    overrides: Partial<{
        authorId: string;
        postId: string;
        content: string;
    }> = {}
){
    return {
        authorId: overrides.authorId ?? new UniqueEntityId().value,
        postId: overrides.postId ?? new UniqueEntityId().value,
        content: overrides.content ?? 'Conteúdo do comentário'
    }
}

describe("CreateCommentUseCase", () => {
    beforeEach(() => {
        commentRepository = new InMemoryCommentRepository();
        postRepository = new InMemoryPostRepository();
        userRepository = new InMemoryUserRepository();
        createPostUseCase = new CreatePostUseCase(postRepository, userRepository);
        sut = new CreateCommentUseCase(commentRepository, userRepository, postRepository);
    });

    it('should create a comment when author and post exists', async () => {
        const user = await seedUser();
        const post = await seedPost(user.id.value);

        const result = await sut.execute(
            makeInput({
                authorId: user.id.value,
                postId: post.id,
                content: 'Bom post'
            })
        );

        expect(result).toEqual(
            expect.objectContaining({
                authorId: user.id.value,
                postId: post.id,
                content: 'Bom post'
            })
        );

        expect(result.createdAt).toBeInstanceOf(Date);
        expect(result.updatedAt).toBeInstanceOf(Date);
    });

    it('should persist the comment correctly', async () => {
        const user = await seedUser();
        const post = await seedPost(user.id.value);

        const result = await sut.execute(
            makeInput({
                authorId: user.id.value,
                postId: post.id,
                content: 'Comentário persistido'
            })
        );

        const found = await commentRepository.findById(new UniqueEntityId(result.id));

        expect(found).not.toBeNull();
        expect(found?.comment.content.value).toBe('Comentário persistido');
        expect(found?.comment.authorId.equals(user.id)).toBe(true);
        expect(found?.comment.postId.value).toBe(post.id);
        expect(found?.author.id).toBe(user.id.value);
    });

    it('should throw NotFoundError when the author does not exist', async () => {
        const user = await seedUser();
        const post = await seedPost(user.id.value);
 
        await expect(
            sut.execute(makeInput({ postId: post.id }))
        ).rejects.toBeInstanceOf(NotFoundError);
    });
 
    it('should throw NotFoundError with the correct message when the author does not exist', async () => {
        const user = await seedUser();
        const post = await seedPost(user.id.value);
 
        await expect(
            sut.execute(makeInput({ postId: post.id }))
        ).rejects.toThrow('Usuário');
    });
 
    it('should throw NotFoundError when the post does not exist', async () => {
        const user = await seedUser();
 
        await expect(
            sut.execute(makeInput({ authorId: user.id.value }))
        ).rejects.toBeInstanceOf(NotFoundError);
    });

    it('should throw NotFoundError with the correct message when the post does not exist', async () => {
        const user = await seedUser();
 
        await expect(
            sut.execute(makeInput({ authorId: user.id.value }))
        ).rejects.toThrow('Post');
    });
 
    it('should not create a comment when the author does not exist', async () => {
        const user = await seedUser();
        const post = await seedPost(user.id.value);
 
        await expect(
            sut.execute(makeInput({ postId: post.id }))
        ).rejects.toThrow();
 
        expect(commentRepository.comments).toHaveLength(0);
    });
 
    it('should not create a comment when the post does not exist', async () => {
        const user = await seedUser();
 
        await expect(
            sut.execute(makeInput({ authorId: user.id.value }))
        ).rejects.toThrow();
 
        expect(commentRepository.comments).toHaveLength(0);
    });
 
    it('should not create a comment when the content is invalid', async () => {
        const user = await seedUser();
        const post = await seedPost(user.id.value);
 
        await expect(
            sut.execute(
                makeInput({
                    authorId: user.id.value,
                    postId: post.id,
                    content: ''
                })
            )
        ).rejects.toThrow();
 
        expect(commentRepository.comments).toHaveLength(0);
    });
})