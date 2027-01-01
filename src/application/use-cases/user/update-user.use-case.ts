import type { UpdateUserInputDTO } from "@/application/dtos/user.dto.js";
import { EmailAlreadyInUseError } from "@/domain/errors/email-already-in-use.error.js";
import { NotFoundError } from "@/domain/errors/not-found.error.js";
import { SlugAlreadyInUseError } from "@/domain/errors/slug-already-in-use.error.js";
import type { UserRepository } from "@/domain/repositories/user.repository.js";
import { Bio } from "@/domain/value-objects/bio.vo.js";
import { Email } from "@/domain/value-objects/email.vo.js";
import { Name } from "@/domain/value-objects/name.vo.js";
import { Slug } from "@/domain/value-objects/slug.vo.js";
import { UniqueEntityId } from "@/domain/value-objects/unique-entity-id.vo.js";

export class UpdateUserUseCase {
    constructor(
        private readonly userRepository: UserRepository
    ) { }

    async execute(id: string, input: UpdateUserInputDTO) {
        const userId = new UniqueEntityId(id);
        const user = await this.userRepository.findById(userId);
        if (!user) {
            throw new NotFoundError('Usuário');
        }

        if (input.email) {
            const newEmail = Email.create(input.email);

            if (!newEmail.equals(user.email)) {
                const existingByEmail = await this.userRepository.findByEmail(newEmail);

                if (existingByEmail && !existingByEmail.id.equals(user.id)) {
                    throw new EmailAlreadyInUseError();
                }

                user.updateEmail(newEmail);
            }
        }

        if (input.name) {
            const newName = Name.create(input.name);
            user.updateName(newName);
        }

        if (input.slug) {
            const newSlug = Slug.create(input.slug);

            if (!newSlug.equals(user.slug)) {
                const existingBySlug = await this.userRepository.findBySlug(newSlug);

                if (existingBySlug && !existingBySlug.id.equals(user.id)) {
                    throw new SlugAlreadyInUseError();
                }

                user.updateSlug(newSlug);
            }
        }

        if (input.bio) {
            const newBio = Bio.create(input.bio);
            user.updateBio(newBio);
        }

        await this.userRepository.save(user);

        return user.toOutputDTO();
    }
}