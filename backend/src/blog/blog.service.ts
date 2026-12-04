import { Injectable, NotFoundException, ConflictException, Inject } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import { DRIZZLE, DrizzleDB } from '../database/database.module';
import { articles } from '../database/schema';
import { eq, desc, and } from 'drizzle-orm';
import { CreateArticleDto } from './dto/create-article.dto';
import { UpdateArticleDto } from './dto/update-article.dto';

@Injectable()
export class BlogService {
  constructor(@Inject(DRIZZLE) private db: DrizzleDB) {}

  async findAll(category?: string, publishedOnly?: boolean) {
    const conditions: any[] = [];
    if (category && category !== 'All') {
      conditions.push(eq(articles.category, category));
    }
    if (publishedOnly) {
      conditions.push(eq(articles.isPublished, true));
    }
    if (conditions.length > 0) {
      return this.db
        .select()
        .from(articles)
        .where(and(...conditions))
        .orderBy(desc(articles.createdAt));
    }
    return this.db.select().from(articles).orderBy(desc(articles.createdAt));
  }

  async findBySlug(slug: string) {
    const [article] = await this.db.select().from(articles).where(eq(articles.slug, slug)).limit(1);
    if (!article) {
      throw new NotFoundException(`Article with slug '${slug}' not found`);
    }
    return article;
  }

  async create(dto: CreateArticleDto) {
    const existing = await this.db.select().from(articles).where(eq(articles.slug, dto.slug)).limit(1);
    if (existing.length > 0) {
      throw new ConflictException(`Article with slug '${dto.slug}' already exists`);
    }

    const id = `art_${Date.now()}`;
    const [created] = await this.db
      .insert(articles)
      .values({
        id,
        ...dto,
      })
      .returning();

    return created;
  }

  async update(slug: string, dto: UpdateArticleDto) {
    await this.findBySlug(slug);
    const [updated] = await this.db
      .update(articles)
      .set({ ...dto, updatedAt: new Date() })
      .where(eq(articles.slug, slug))
      .returning();

    return updated;
  }

  async remove(slug: string) {
    await this.findBySlug(slug);
    await this.db.delete(articles).where(eq(articles.slug, slug));
    return { success: true, message: `Article '${slug}' deleted` };
  }

  async saveUploadedImage(dataUri: string, originalFilename?: string): Promise<{ url: string; filename: string }> {
    const uploadDir = path.join(process.cwd(), 'uploads', 'journal');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    // Match data URI header
    const matches = dataUri.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
    let buffer: Buffer;
    let ext = 'jpg';

    if (matches && matches.length === 3) {
      const mime = matches[1];
      buffer = Buffer.from(matches[2], 'base64');
      if (mime.includes('png')) ext = 'png';
      else if (mime.includes('webp')) ext = 'webp';
      else if (mime.includes('svg')) ext = 'svg';
      else if (mime.includes('gif')) ext = 'gif';
    } else {
      buffer = Buffer.from(dataUri, 'base64');
    }

    const safeBase = (originalFilename || 'journal-media')
      .replace(/[^a-zA-Z0-9_-]/g, '-')
      .replace(/-+/g, '-')
      .slice(0, 40);
    const filename = `${Date.now()}-${safeBase || 'image'}.${ext}`;
    const filePath = path.join(uploadDir, filename);

    await fs.promises.writeFile(filePath, buffer);

    const publicUrl = `/uploads/journal/${filename}`;
    return { url: publicUrl, filename };
  }
}
