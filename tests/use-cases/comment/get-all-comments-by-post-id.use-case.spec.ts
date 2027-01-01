import { GetAllCommentsByPostIdUseCase } from "@/application/use-cases/comment/get-all-comments-by-post-id.use-case.js";
import { CreatePostUseCase } from "@/application/use-cases/post/create-post.use-case.js";
import { Comment } from "@/domain/entities/comment.entity.js";
import { User } from "@/domain/entities/user.entity.js";
import { PostStatus } from "@/domain/enums/post-status.enum.js";
import { NotFoundError } from "@/domain/errors/not-found.error.js";
import type { AuthorData } from "@/domain/types/author.type.js";
import { Content } from "@/domain/value-objects/content.vo.js";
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
let sut: GetAllCommentsByPostIdUseCase;
 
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
 
function makeComment(
    overrides: Partial<{
        authorId: UniqueEntityId;
        postId: string;
        content: string;
    }> = {}
){
    return Comment.create({
        authorId: overrides.authorId ?? new UniqueEntityId(),
        postId: new UniqueEntityId(overrides.postId),
        content: Content.create(overrides.content ?? 'Conteúdo do comentário')
    });
}

describe('GetAllCommentsByPostIdUseCase', () => {
    beforeEach(() => {
        commentRepository = new InMemoryCommentRepository();
        postRepository = new InMemoryPostRepository();
        userRepository = new InMemoryUserRepository();
        createPostUseCase = new CreatePostUseCase(postRepository, userRepository);
        sut = new GetAllCommentsByPostIdUseCase(commentRepository, postRepository);
    });

    it('should throw NotFoundError when the post does not exist', async () => {
        await expect(
            sut.execute(new UniqueEntityId().value)
        ).rejects.toBeInstanceOf(NotFoundError);
    });
 
    it('should throw NotFoundError with the correct message', async () => {
        await expect(
            sut.execute(new UniqueEntityId().value)
        ).rejects.toThrow('Post');
    });
 
    it('should return an empty list when the post has no comments', async () => {
        const user = await seedUser();
        const post = await seedPost(user.id.value);
 
        const result = await sut.execute(post.id);
 
        expect(result).toEqual([]);
    });
 
    it('should return the comments of the post with their authors', async () => {
        const ana = await seedUser({ name: 'Ana Silva', email: 'ana@gmail.com', slug: 'anasilva' });
        const bruno = await seedUser({ name: 'Bruno Costa', email: 'bruno@gmail.com', slug: 'brunocosta' });
        const post = await seedPost(ana.id.value);
 
        const first = makeComment({ authorId: ana.id, postId: post.id, content: 'Primeiro' });
        const second = makeComment({ authorId: bruno.id, postId: post.id, content: 'Segundo' });
        await commentRepository.create(first);
        await commentRepository.create(second);
 
        const result = await sut.execute(post.id);
 
        expect(result).toHaveLength(2);
        expect(result).toEqual([
            {
                id: first.id.value,
                postId: post.id,
                content: 'Primeiro',
                createdAt: first.createdAt,
                updatedAt: first.updatedAt,
                author: makeAuthorData(ana)
            },
            {
                id: second.id.value,
                postId: post.id,
                content: 'Segundo',
                createdAt: second.createdAt,
                updatedAt: second.updatedAt,
                author: makeAuthorData(bruno)
            }
        ]);
    });
 
    it('should return only the comments of the requested post', async () => {
        const user = await seedUser();
        const post = await seedPost(user.id.value);
        const otherPost = await seedPost(user.id.value);
 
        await commentRepository.create(
            makeComment({ authorId: user.id, postId: post.id, content: 'Do post' })
        );
        await commentRepository.create(
            makeComment({ authorId: user.id, postId: otherPost.id, content: 'De outro post' })
        );
 
        const result = await sut.execute(post.id);
 
        expect(result).toHaveLength(1);
        expect(result[0]?.content).toBe('Do post');
        expect(result[0]?.postId).toBe(post.id);
    });
})