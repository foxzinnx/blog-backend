import type { User } from "../entities/user.entity.js";
import type { Email } from "../value-objects/email.vo.js";
import type { Slug } from "../value-objects/slug.vo.js";
import type { UniqueEntityId } from "../value-objects/unique-entity-id.vo.js";

export interface UserRepository {
    create(user: User): Promise<void>;
    findById(id: UniqueEntityId): Promise<User | null>;
    findByEmail(email: Email): Promise<User | null>;
    findBySlug(slug: Slug): Promise<User | null>;
    save(user: User): Promise<void>;
    delete(id: UniqueEntityId): Promise<void>;
}