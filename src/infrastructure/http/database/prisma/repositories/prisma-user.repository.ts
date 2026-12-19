import type { User } from "@/domain/entities/user.entity.js";
import type { UserRepository } from "@/domain/repositories/user.repository.js";
import type { UniqueEntityId } from "@/domain/value-objects/unique-entity-id.vo.js";
import { UserMapper } from "../mappers/user.mapper.js";
import { prisma } from "../prisma.js";
import type { Email } from "@/domain/value-objects/email.vo.js";
import type { Slug } from "@/domain/value-objects/slug.vo.js";

export class PrismaUserRepository implements UserRepository {
    async create(user: User): Promise<void> {
        const data = UserMapper.toPrisma(user);

        await prisma.user.create({ data });
    }

    async findById(id: UniqueEntityId): Promise<User | null> {
        const row = await prisma.user.findUnique({
            where: { id: id.value }
        });

        if (!row) return null;

        return UserMapper.toDomain(row);
    }

    async findByEmail(email: Email): Promise<User | null> {
        const row = await prisma.user.findUnique({
            where: { email: email.value }
        });

        if (!row) return null;

        return UserMapper.toDomain(row);
    }

    async findBySlug(slug: Slug): Promise<User | null> {
        const row = await prisma.user.findUnique({
            where: { slug: slug.value }
        });

        if (!row) return null;

        return UserMapper.toDomain(row);
    }

    async save(user: User): Promise<void> {
        const data = UserMapper.toPrisma(user);

        await prisma.user.update({
            where: { id: data.id },
            data
        });
    }

    async delete(id: UniqueEntityId): Promise<void> {
        await prisma.user.delete({ where: { id: id.value } });
    }
}