import { User } from "../../../domain/entities/user.entity.js";
import { EmailAlreadyInUseError } from "../../../domain/errors/email-already-in-use.error.js";
import { SlugAlreadyInUseError } from "../../../domain/errors/slug-already-in-use.error.js";
import type { UserRepository } from "../../../domain/repositories/user.repository.js";
import { Email } from "../../../domain/value-objects/email.vo.js";
import { Name } from "../../../domain/value-objects/name.vo.js";
import { Slug } from "../../../domain/value-objects/slug.vo.js";
import type { CreateUserInputDTO, UserOutputDTO } from "../../dtos/user.dto.js";
import type { Hasher } from "../../ports/hasher.js";

export class CreateUserUseCase {
    constructor(
        private readonly userRepository: UserRepository,
        private readonly hasher: Hasher
    ) { }

    async execute(input: CreateUserInputDTO): Promise<UserOutputDTO> {
        const email = Email.create(input.email);
        const existingEmail = await this.userRepository.findByEmail(email);
        if (existingEmail) {
            throw new EmailAlreadyInUseError();
        }

        const slug = Slug.create(input.slug)
        const existingSlug = await this.userRepository.findBySlug(slug);
        if (existingSlug) {
            throw new SlugAlreadyInUseError();
        }

        const hashedPassword = await this.hasher.hash(input.password);

        const user = User.create({
            name: Name.create(input.name),
            email,
            passwordHash: hashedPassword,
            slug
        });

        await this.userRepository.create(user);

        return user.toOutputDTO();
    }
}