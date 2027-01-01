import { User } from "@/domain/entities/user.entity.js";
import type { UserRole } from "@/domain/types/user-role.js";
import { Bio } from "@/domain/value-objects/bio.vo.js";
import { Email } from "@/domain/value-objects/email.vo.js";
import { Name } from "@/domain/value-objects/name.vo.js";
import { Slug } from "@/domain/value-objects/slug.vo.js";
import { UniqueEntityId } from "@/domain/value-objects/unique-entity-id.vo.js";
import type { User as PrismaUser } from "@/generated/prisma/client.js";

export class UserMapper {
    static toDomain(raw: PrismaUser): User {
        return User.reconstitute(
            {
                name: Name.create(raw.name),
                slug: Slug.create(raw.slug),
                bio: raw.bio !== null ? Bio.create(raw.bio) : null,
                email: Email.create(raw.email),
                passwordHash: raw.passwordHash,
                role: raw.role as UserRole,
                createdAt: raw.createdAt,
                updatedAt: raw.updatedAt
            },
            new UniqueEntityId(raw.id)
        )
    }

    static toPrisma(user: User){
        return {
            id: user.id.value,
            name: user.name.value,
            slug: user.slug.value,
            bio: user.bio?.value ?? null,
            email: user.email.value,
            passwordHash: user.passwordHash,
            role: user.role as UserRole,
            createdAt: user.createdAt,
            updatedAt: user.updatedAt
        }
    }
}