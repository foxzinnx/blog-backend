import type { AuthenticateUserInputDTO, AuthenticateUserOutputDTO } from "@/application/dtos/user.dto.js";
import type { Hasher } from "@/application/ports/hasher.js";
import type { GenerateTokenPairService } from "@/application/services/generate-token-pair.service.js";
import { InvalidCredentialsError } from "@/domain/errors/invalid-credentials.error.js";
import { NotFoundError } from "@/domain/errors/not-found.error.js";
import type { UserRepository } from "@/domain/repositories/user.repository.js";
import { Email } from "@/domain/value-objects/email.vo.js";

export class AuthenticateUserUseCase {
    constructor(
        private readonly userRepository: UserRepository,
        private readonly hasher: Hasher,
        private readonly generateTokenPair: GenerateTokenPairService
    ) { }

    async execute(input: AuthenticateUserInputDTO): Promise<AuthenticateUserOutputDTO> {
        const email = Email.create(input.email);
        const user = await this.userRepository.findByEmail(email);
        if (!user) {
            throw new NotFoundError("Usuário");
        }

        const passwordMatch = await this.hasher.compare(
            input.password,
            user.passwordHash,
        );

        if (!passwordMatch) {
            throw new InvalidCredentialsError();
        }

        const { accessToken, refreshToken } = await this.generateTokenPair.execute(
            user.id.value,
            user.role
        )

        return {
            user: user.toOutputDTO(),
            accessToken,
            refreshToken
        }
    }
}
