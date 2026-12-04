import { Injectable, UnauthorizedException, ConflictException, Inject } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { DRIZZLE, DrizzleDB } from '../database/database.module';
import { users } from '../database/schema';
import { eq } from 'drizzle-orm';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

@Injectable()
export class AuthService {
  constructor(
    @Inject(DRIZZLE) private db: DrizzleDB,
    private jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const existing = await this.db.select().from(users).where(eq(users.email, dto.email.toLowerCase())).limit(1);
    if (existing.length > 0) {
      throw new ConflictException('An account with this email already exists');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const userId = `usr_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

    const [newUser] = await this.db
      .insert(users)
      .values({
        id: userId,
        email: dto.email.toLowerCase(),
        passwordHash,
        name: dto.name,
        phone: dto.phone || null,
        role: 'customer',
        prefs: {
          payment: 'bKash',
          notifyEmail: true,
          notifySms: true,
          notifyWhatsapp: true,
          newsletter: false,
          twoFactor: false,
        },
      })
      .returning();

    const { passwordHash: _, ...safeUser } = newUser;
    const token = this.jwtService.sign({
      sub: safeUser.id,
      email: safeUser.email,
      role: safeUser.role,
    });

    return {
      user: safeUser,
      accessToken: token,
    };
  }

  async login(dto: LoginDto) {
    const [user] = await this.db.select().from(users).where(eq(users.email, dto.email.toLowerCase())).limit(1);
    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const isValid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!isValid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const { passwordHash: _, ...safeUser } = user;
    const token = this.jwtService.sign({
      sub: safeUser.id,
      email: safeUser.email,
      role: safeUser.role,
    });

    return {
      user: safeUser,
      accessToken: token,
    };
  }

  async getProfile(userId: string) {
    const [user] = await this.db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!user) {
      throw new UnauthorizedException('User not found');
    }
    const { passwordHash: _, ...safeUser } = user;
    return safeUser;
  }
}
