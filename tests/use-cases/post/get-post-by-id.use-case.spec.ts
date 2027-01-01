import { GetPostByIdUseCase } from "@/application/use-cases/post/get-post-by-id.use-case.js";
import { Post } from "@/domain/entities/post.entity.js";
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
import { beforeEach, describe, expect, it } from "vitest";

let postRepository: InMemoryPostRepository;
let sut: GetPostByIdUseCase;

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

function makePost(
    authorId: UniqueEntityId,
    content = 'Conteúdo do post',
    status: PostStatus = PostStatus.PUBLISHED
){
    return Post.create({
        authorId,
        content: Content.create(content),
        status
    });
}

describe('GetPostByIdUseCase', () => {
    beforeEach(() => {
        postRepository = new InMemoryPostRepository();
        sut = new GetPostByIdUseCase(postRepository);
    });

    it('should return a post with author data when it exists', async () => {
        const user = makeUser({
            name: 'Bryan Gomes',
            slug: 'bryangomes'
        });
        const post = makePost(user.id, 'Conteúdo do post');

        postRepository.posts.push(post);
        postRepository.authors.push(makeAuthorData(user));

        const result = await sut.execute(post.id.value);

        expect(result).toEqual({
            id: post.id.value,
            content: "Conteúdo do post",
            status: PostStatus.PUBLISHED,
            publishedAt: expect.any(Date) || null,
            createdAt: expect.any(Date),
            updatedAt: expect.any(Date),
            author: {
                id: user.id.value,
                name: 'Bryan Gomes',
                slug: 'bryangomes',
                bio: null
            }
        });
    });

    it('should throw NotFoundError when post does not exist', async () => {
        const nonExistentId = new UniqueEntityId().value;

        await expect(sut.execute(nonExistentId)).rejects.toBeInstanceOf(NotFoundError);
    });

    it('should return the correct author information', async () => {
        const user = makeUser({
            name: 'Maria Silva',
            slug: 'mariasilva'
        });
        const post = makePost(user.id, 'Post da maria');

        postRepository.posts.push(post);
        postRepository.authors.push(makeAuthorData(user));

        const result = await sut.execute(post.id.value);

        expect(result.author).toEqual({
            id: user.id.value,
            name: user.name.value,
            slug: user.slug.value,
            bio: null
        });
        expect(result.content).toBe('Post da maria');
    });

    it('should work with different post statuses', async () => {
        const user = makeUser();
        const post = makePost(user.id, 'Post em rascunho', PostStatus.DRAFT);

        postRepository.posts.push(post);
        postRepository.authors.push(makeAuthorData(user));

        const result = await sut.execute(post.id.value);

        expect(result.status).toBe(PostStatus.DRAFT);
    })
})