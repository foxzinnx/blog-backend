import { GetAllPostsUseCase } from "@/application/use-cases/post/get-all-posts.use-case.js";
import { Post } from "@/domain/entities/post.entity.js";
import { User } from "@/domain/entities/user.entity.js";
import { PostStatus } from "@/domain/enums/post-status.enum.js";
import type { AuthorData } from "@/domain/types/author.type.js";
import { Content } from "@/domain/value-objects/content.vo.js";
import { Email } from "@/domain/value-objects/email.vo.js";
import { Name } from "@/domain/value-objects/name.vo.js";
import { Slug } from "@/domain/value-objects/slug.vo.js";
import type { UniqueEntityId } from "@/domain/value-objects/unique-entity-id.vo.js";
import { InMemoryPostRepository } from "tests/repositories/in-memory-post.repository.js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

let postRepository: InMemoryPostRepository;
let sut: GetAllPostsUseCase;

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

describe('GetAllPostsUseCase', () => {
    beforeEach(() => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date('2026-01-01T10:00:00.000Z'))
        postRepository = new InMemoryPostRepository();
        sut = new GetAllPostsUseCase(postRepository);
    });

    afterEach(() => {
        vi.useRealTimers();
    })

    it('should return an empty array when there are no posts', async () => {
        const result = await sut.execute();

        expect(result).toEqual([]);
    });

    it('should return all posts with their authors', async () => {
        const user1 = makeUser({ name: 'Bryan Gomes', email: 'email1@gmail.com', slug: 'bryangomes' });
        const user2 = makeUser({ name: 'Ingrid L', email: 'ingrid@gmail.com', slug: 'ingridplaurant' });

        const post1 = makePost(user1.id, "Primeiro post");
        const post2 = makePost(user2.id, "Segundo post");

        postRepository.posts.push(post1, post2);
        postRepository.authors.push(makeAuthorData(user1), makeAuthorData(user2));

        const result = await sut.execute();

        expect(result).toHaveLength(2);

        expect(result[0]).toEqual(
            expect.objectContaining({
                post: expect.any(Post),
                author: expect.objectContaining({
                    id: expect.any(String),
                    name: expect.any(String),
                    slug: expect.any(String)
                })
            })
        );
    });

    it('should return posts ordered by createdAt descending (newest first)', async () => {
        const user = makeUser();
        postRepository.authors.push(makeAuthorData(user));

        const olderPost = makePost(user.id, "Post mais antigo");

        vi.advanceTimersByTime(100);

        const newerPost = makePost(user.id, "Post recente");

        postRepository.posts.push(olderPost, newerPost);

        const result = await sut.execute();

        expect(result).toHaveLength(2);
        expect(result[0]?.post.content.value).toBe("Post recente");
        expect(result[1]?.post.content.value).toBe("Post mais antigo");
    });

    it('should include the correct author data for each post', async () => {
        const user = makeUser({
            name: 'João Pedro',
            slug: 'joaopedro'
        });

        const post = makePost(user.id, "Post do joão");

        postRepository.posts.push(post);
        postRepository.authors.push(makeAuthorData(user));

        const result = await sut.execute();

        expect(result).toHaveLength(1);
        expect(result[0]?.author).toEqual({
            id: user.id.value,
            name: 'João Pedro',
            slug: 'joaopedro',
            bio: null
        });
        expect(result[0]?.post.content.value).toBe('Post do joão');
    });

    it('should return multiple posts from the same author', async () => {
        const user = makeUser();
        postRepository.authors.push(makeAuthorData(user));

        const post1 = makePost(user.id, "Post 1");
        const post2 = makePost(user.id, "Post 2");
        const post3 = makePost(user.id, "Post 3");

        postRepository.posts.push(post1, post2, post3);

        const result = await sut.execute();

        expect(result).toHaveLength(3);

        result.forEach((item) => {
            expect(item.author.id).toBe(user.id.value)
        })
    })
})