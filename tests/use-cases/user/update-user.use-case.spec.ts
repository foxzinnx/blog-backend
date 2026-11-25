import type { UpdateUserInputDTO } from "@/application/dtos/user.dto.js";
import { UpdateUserUseCase } from "@/application/use-cases/user/update-user.use-case.js";
import { User } from "@/domain/entities/user.entity.js";
import { EmailAlreadyInUseError } from "@/domain/errors/email-already-in-use.error.js";
import { NotFoundError } from "@/domain/errors/not-found.error.js";
import { SlugAlreadyInUseError } from "@/domain/errors/slug-already-in-use.error.js";
import { Bio } from "@/domain/value-objects/bio.vo.js";
import { Email } from "@/domain/value-objects/email.vo.js";
import { Name } from "@/domain/value-objects/name.vo.js";
import { Slug } from "@/domain/value-objects/slug.vo.js";
import { UniqueEntityId } from "@/domain/value-objects/unique-entity-id.vo.js";
import { InMemoryUserRepository } from "tests/repositories/in-memory-user.repository.js";
import { beforeEach, describe, expect, it } from "vitest";

let userRepository: InMemoryUserRepository;
let sut: UpdateUserUseCase;

function makeUser(overrides: Partial<{
    id: string;
    name: string;
    email: string;
    slug: string;
    bio?: string;
}> = {}){
    const user = User.create({
        name: Name.create(overrides.name ?? 'Bryan Gomes'),
        email: Email.create(overrides.email ?? 'bryan@gmail.com'),
        passwordHash: 'hashed-password',
        slug: Slug.create(overrides.slug ?? 'bryangomes')
    });

    if(overrides.bio){
        user.updateBio(Bio.create(overrides.bio));
    }

    return user;
}

function makeUpdateInput(overrides: Partial<UpdateUserInputDTO> = {}): UpdateUserInputDTO {
    return {
        name: overrides.name!,
        email: overrides.email!,
        slug: overrides.slug!,
        bio: overrides.bio!
    }
}

describe('UpdateUserUseCase', () => {
    beforeEach(() => {
        userRepository = new InMemoryUserRepository();
        sut = new UpdateUserUseCase(userRepository);
    });

    it('should update user with valid data', async () => {
        const user = makeUser();
        await userRepository.create(user);

        const input = makeUpdateInput({
            name: "Bryan atualizado",
            email: "bryanatualizado@gmail.com",
            slug: "bryanatualizado",
            bio: "novabio"
        });

        const result = await sut.execute(user.id.value, input);

        expect(result).toEqual(
            expect.objectContaining({
                name: "Bryan atualizado",
                email: "bryanatualizado@gmail.com",
                slug: "bryanatualizado",
                bio: "novabio"
            })
        );

        const updatedUser = await userRepository.findById(user.id);
        expect(updatedUser?.name.value).toBe('Bryan atualizado');
        expect(updatedUser?.email.value).toBe('bryanatualizado@gmail.com');
        expect(updatedUser?.slug.value).toBe('bryanatualizado');
        expect(updatedUser?.bio?.value).toBe('novabio');
    });

    it('should throw NotFoundError when user does not exist', async () => {
        const nonExistentId = new UniqueEntityId().toString();

        await expect(
            sut.execute(nonExistentId, makeUpdateInput({ name: 'Qualquer '}))
        ).rejects.toBeInstanceOf(NotFoundError)
    });

    it('should throw EmailAlreadyInUseError when email is already taken by another user', async () => {
        const user1 = makeUser({ email: "user1@gmail.com", slug: "user1" });
        const user2 = makeUser({ email: "user2@gmail.com", slug: "user2" });

        await userRepository.create(user1);
        await userRepository.create(user2);

        await expect(
            sut.execute(user2.id.value, makeUpdateInput({ email: 'user1@gmail.com' }))
        ).rejects.toBeInstanceOf(EmailAlreadyInUseError)
    });

    it('should throw SlugAlreadyInUseError when slug is already taken by another user', async () => {
        const user1 = makeUser({ email: "user1@gmail.com", slug: "user1" });
        const user2 = makeUser({ email: "user2@gmail.com", slug: "user2" });

        await userRepository.create(user1);
        await userRepository.create(user2);

        await expect(
            sut.execute(user2.id.value, makeUpdateInput({ slug: 'user1' }))
        ).rejects.toBeInstanceOf(SlugAlreadyInUseError)
    })

    it('should allow updating slug to the same value (no-change)', async () => {
        const user = makeUser({ slug: 'bryangomes' });
        await userRepository.create(user);

        const result = await sut.execute(
            user.id.value,
            makeUpdateInput({ slug: 'bryangomes' })
        );

        expect(result.slug).toBe('bryangomes');
    });

    it('should update only the provided fields (partial update)', async () => {
        const user = makeUser({
            name: 'Bryan Gomes',
            email: 'bryangomes@gmail.com',
            slug: 'bryangomes'
        });
        await userRepository.create(user);

        const result = await sut.execute(
            user.id.value,
            makeUpdateInput({ name: 'Bryan Atualizado' })
        );

        expect(result.name).toBe('Bryan Atualizado');
        expect(result.email).toBe('bryangomes@gmail.com');
        expect(result.slug).toBe('bryangomes');
    });

    it('should update only bio', async () => {
        const user = makeUser();
        await userRepository.create(user);

        const result = await sut.execute(
            user.id.value,
            makeUpdateInput({ bio: 'Bio atualizada' })
        );

        expect(result.bio).toBe('Bio atualizada');
    });

    it('should persist the changes in the repository', async () => {
        const user = makeUser();
        await userRepository.create(user);

        await sut.execute(
            user.id.value,
            makeUpdateInput({
                name: 'Nome persistido',
                email: 'persistido@gmail.com'
            })
        );

        const persisted = await userRepository.findById(user.id);
        expect(persisted?.name.value).toBe('Nome persistido');
        expect(persisted?.email.value).toBe('persistido@gmail.com');
    })
})