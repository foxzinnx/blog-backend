import { DeleteUserUseCase } from "@/application/use-cases/user/delete-user.use-case.js";
import { User } from "@/domain/entities/user.entity.js";
import { NotFoundError } from "@/domain/errors/not-found.error.js";
import { Email } from "@/domain/value-objects/email.vo.js";
import { Name } from "@/domain/value-objects/name.vo.js";
import { Slug } from "@/domain/value-objects/slug.vo.js";
import { UniqueEntityId } from "@/domain/value-objects/unique-entity-id.vo.js";
import { InMemoryUserRepository } from "tests/repositories/in-memory-user.repository.js";
import { beforeEach, describe, expect, it } from "vitest";

let userRepository: InMemoryUserRepository;
let sut: DeleteUserUseCase;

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

describe('DeleteUserUseCase', () => {
    beforeEach(() => {
        userRepository = new InMemoryUserRepository();
        sut = new DeleteUserUseCase(userRepository);
    });

    it('should delete the authenticated user', async () => {
        const user = makeUser();
        await userRepository.create(user);

        await sut.execute(user.id.value);

        const deletedUser = await userRepository.findById(user.id);
        expect(deletedUser).toBeNull();
    });

    it('should throw NotFoundError when the authenticated user does not exist', async () => {
        const nonExistentId = new UniqueEntityId().toString();

        await expect(sut.execute(nonExistentId)).rejects.toBeInstanceOf(NotFoundError);
    });

    it('should throw NotFoundError with the correct message', async () => {
        const user1 = makeUser({ email: 'user1@gmail.com', slug: 'user1' });
        const user2 = makeUser({ email: 'user2@gmail.com', slug: 'user2' });

        await userRepository.create(user1);
        await userRepository.create(user2);

        await sut.execute(user1.id.value);

        const deleted = await userRepository.findById(user1.id);
        const remaining = await userRepository.findById(user2.id);

        expect(deleted).toBeNull();
        expect(remaining).toBeTruthy();
    })
})