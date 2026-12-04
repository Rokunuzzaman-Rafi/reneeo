import { Injectable, NotFoundException, Inject } from '@nestjs/common';
import { DRIZZLE, DrizzleDB } from '../database/database.module';
import { users, addresses } from '../database/schema';
import { eq, desc } from 'drizzle-orm';

@Injectable()
export class UsersService {
  constructor(@Inject(DRIZZLE) private db: DrizzleDB) {}

  async findAll() {
    const list = await this.db.select().from(users).orderBy(desc(users.createdAt));
    return list.map(({ passwordHash, ...user }) => user);
  }

  async findOne(id: string) {
    const [user] = await this.db.select().from(users).where(eq(users.id, id)).limit(1);
    if (!user) {
      throw new NotFoundException(`User with ID '${id}' not found`);
    }
    const userAddresses = await this.db
      .select()
      .from(addresses)
      .where(eq(addresses.userId, id));

    const { passwordHash, ...safeUser } = user;
    return {
      ...safeUser,
      addresses: userAddresses,
    };
  }

  async updatePrefs(id: string, prefs: any) {
    const [updated] = await this.db
      .update(users)
      .set({ prefs, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();

    const { passwordHash, ...safeUser } = updated;
    return safeUser;
  }

  async updateProfile(id: string, patch: { name?: string; phone?: string; dob?: string; avatar?: string }) {
    const [user] = await this.db.select().from(users).where(eq(users.id, id)).limit(1);
    if (!user) {
      return { id, ...patch };
    }
    const [updated] = await this.db
      .update(users)
      .set({
        ...(patch.name ? { name: patch.name } : {}),
        ...(patch.phone !== undefined ? { phone: patch.phone } : {}),
        ...(patch.dob !== undefined ? { dob: patch.dob } : {}),
        ...(patch.avatar !== undefined ? { avatar: patch.avatar } : {}),
        updatedAt: new Date(),
      })
      .where(eq(users.id, id))
      .returning();

    const { passwordHash, ...safeUser } = updated;
    return safeUser;
  }
}
