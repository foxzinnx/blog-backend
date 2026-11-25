import { GenerateTokenPairService } from "@/application/services/generate-token-pair.service.js";
import { AuthenticateUserUseCase } from "@/application/use-cases/user/authenticate-user.use-case.js";
import { User } from "@/domain/entities/user.entity.js";
import { InvalidCredentialsError } from "@/domain/errors/invalid-credentials.error.js";
import { Bio } from "@/domain/value-objects/bio.vo.js";
import { Email } from "@/domain/value-objects/email.vo.js";
import { Name } from "@/domain/value-objects/name.vo.js";
import { Slug } from "@/domain/value-objects/slug.vo.js";
import { FakeEncrypter } from "tests/fakes/fake-encrypter.js";
import { FakeHasher } from "tests/fakes/fake-hasher.js";
import { FakeTokenHasher } from "tests/fakes/fake-token-hasher.js";
import { InMemoryRefreshTokenRepository } from "tests/repositories/in-memory-refresh-token.repository.js";
import { InMemoryUserRepository } from "tests/repositories/in-memory-user.repository.js";
import { beforeEach, describe, expect, it } from "vitest";

let userRepository: InMemoryUserRepository;
let refreshTokenRepository: InMemoryRefreshTokenRepository;
let hasher: FakeHasher;
let encrypter: FakeEncrypter;
let tokenHasher: FakeTokenHasher;
let generateTokenPair: GenerateTokenPairService;
let sut: AuthenticateUserUseCase;

describe('AuthenticateUserUseCase', () => {
    beforeEach(async () => {
        userRepository = new InMemoryUserRepository();
        refreshTokenRepository = new InMemoryRefreshTokenRepository();
        hasher = new FakeHasher();
        encrypter = new FakeEncrypter();
        tokenHasher = new FakeTokenHasher();
        generateTokenPair = new GenerateTokenPairService(
            encrypter,
            tokenHasher,
            refreshTokenRepository
        );
        sut = new AuthenticateUserUseCase(userRepository, hasher, generateTokenPair);
        
        const passwordHash = await hasher.hash('minhasenhasecreta123')

        const user = User.create({
            name: Name.create('John Doe'),
            slug: Slug.create('johndoe'),
            bio: Bio.create('Essa é minha bio'),
            email: Email.create('teste@gmail.com'),
            passwordHash
        });

        await userRepository.create(user);
    });

    it('should authenticate with valid credentials', async () => {
        const result = await sut.execute({
            email: 'teste@gmail.com',
            password: 'minhasenhasecreta123'
        });

        expect(result.user.id).toBeDefined();
        expect(result.accessToken).toBeDefined();
        expect(result.refreshToken).toBeDefined();
    });

    it('should generate an access token with sub and USER role', async () => {
        const result = await sut.execute({
            email: 'teste@gmail.com',
            password: 'minhasenhasecreta123'
        });

        const payload = JSON.parse(result.accessToken);
        expect(payload.role).toBe('USER');
        expect(payload.sub).toBe(userRepository.items[0]?.id.value);
    });

    it('should persist a hashed refresh token linked to the user', async () => {
        const user = userRepository.items[0];

        const result = await sut.execute({
            email: 'teste@gmail.com',
            password: 'minhasenhasecreta123'
        });

        const storedtoken = refreshTokenRepository.items[0];
        expect(storedtoken?.userId.value).toBe(user?.id.value);
        expect(storedtoken?.role).toBe('USER');
        expect(storedtoken?.tokenHash).not.toBe(result.refreshToken)
    });

    it('should not authenticate with a non-existent email', async () => {
        await expect(
            sut.execute({ email: 'unknown@gmail.com', password: 'senhaaleatoria' })
        ).rejects.toThrow();
    });

    it('should not authenticate with a wrong password', async () => {
        await expect(
            sut.execute({ email: 'teste@gmail.com', password: 'senhaerrada' })
        ).rejects.toThrow();
    });
})