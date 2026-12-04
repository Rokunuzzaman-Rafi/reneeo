import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsBoolean, IsInt, IsNotEmpty, IsObject, IsOptional, IsString } from 'class-validator';

export class CreateArticleDto {
  @ApiProperty({ example: 'how-to-check-battery-cycles-on-macbook' })
  @IsString()
  @IsNotEmpty()
  slug: string;

  @ApiProperty({ example: 'How to Check Battery Cycles on MacBook Pro' })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({
    example: 'Step-by-step diagnostic guide for testing genuine battery life before buying used.',
  })
  @IsString()
  @IsNotEmpty()
  standfirst: string;

  @ApiProperty({ example: 'Lab Notes' })
  @IsString()
  @IsNotEmpty()
  category: string;

  @ApiProperty({ example: 'tanvir' })
  @IsString()
  @IsNotEmpty()
  author: string;

  @ApiProperty({ example: 5 })
  @IsInt()
  readTime: number;

  @ApiPropertyOptional({ example: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8' })
  @IsOptional()
  @IsString()
  coverImageUrl?: string;

  @ApiPropertyOptional({
    example: {
      metaTitle: 'How to Check Battery Cycles on MacBook Pro | Reneoo Lab',
      metaDescription: 'Step-by-step diagnostic guide for testing genuine MacBook battery life in Bangladesh.',
      focusKeyword: 'MacBook battery cycles',
      canonicalUrl: 'https://reneoo.com/journal/how-to-check-battery-cycles-on-macbook',
      ogImage: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8',
      noIndex: false,
      structuredDataType: 'TechArticle',
    },
  })
  @IsOptional()
  @IsObject()
  seo?: {
    metaTitle?: string;
    metaDescription?: string;
    focusKeyword?: string;
    canonicalUrl?: string;
    ogImage?: string;
    noIndex?: boolean;
    structuredDataType?: string;
  };

  @ApiProperty({ example: ['MacBook', 'Battery', 'Tips'] })
  @IsArray()
  tags: string[];

  @ApiProperty({
    example: { kind: 'laptop', tone: 'silver', a: '#aeb0bb', b: '#f2f2f6', num: '03' },
  })
  @IsObject()
  art: { kind: string; tone: string; a: string; b: string; num: string };

  @ApiProperty({
    example: [
      { t: 'p', v: 'Every battery degrades over time, but Apple laptops keep detailed controller records.' },
    ],
  })
  @IsArray()
  blocks: any[];

  @ApiPropertyOptional({ example: false })
  @IsOptional()
  @IsBoolean()
  featured?: boolean;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  isPublished?: boolean;
}
