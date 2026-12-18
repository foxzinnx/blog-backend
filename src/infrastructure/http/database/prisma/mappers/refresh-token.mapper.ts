import { RefreshToken } from "@/domain/entities/refresh-token.entity.js";
import type { UserRole } from "@/domain/types/user-role.js";
import { UniqueEntityId } from "@/domain/value-objects/unique-entity-id.vo.js";
import type { RefreshToken as PrismaRefreshToken } from "@/generated/prisma/client.js";

export class RefreshTokenMapper {
    static toDomain(raw: PrismaRefreshToken): RefreshToken {
        return RefreshToken.reconstitute(
            {
                userId: new UniqueEntityId(raw.userId),
                role: raw.role as UserRole,
                tokenHash: raw.tokenHash,
                expiresAt: raw.expiresAt,
                revokedAt: raw.revokedAt ?? null,
                createdAt: raw.createdAt
            },
            new UniqueEntityId(raw.id)
        )
    }

    static toPrisma(refreshToken: RefreshToken) {
        return {
            id: refreshToken.id.value,
            userId: refreshToken.userId.value,
            role: refreshToken.role as UserRole,
            tokenHash: refreshToken.tokenHash,
            expiresAt: refreshToken.expiresAt,
            revokedAt: refreshToken.revokedAt ?? null,
            createdAt: refreshToken.createdAt
        }
    }
}