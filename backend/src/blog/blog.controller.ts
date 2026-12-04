import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  BadRequestException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { BlogService } from './blog.service';
import { CreateArticleDto } from './dto/create-article.dto';
import { UpdateArticleDto } from './dto/update-article.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';

@ApiTags('Blog & Journal CMS')
@Controller('blog')
export class BlogController {
  constructor(private readonly blogService: BlogService) {}

  @Get()
  @ApiOperation({ summary: 'Get all journal articles, optionally filtered by category or published status' })
  findAll(@Query('category') category?: string, @Query('published') published?: string) {
    return this.blogService.findAll(category, published === 'true');
  }

  @Get(':slug')
  @ApiOperation({ summary: 'Get article details by slug' })
  findBySlug(@Param('slug') slug: string) {
    return this.blogService.findBySlug(slug);
  }

  @Post('upload-image')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Upload journal media image (Admin only)' })
  async uploadImage(@Body() body: { dataUri: string; filename?: string }) {
    if (!body?.dataUri) {
      throw new BadRequestException('Image data is required');
    }
    return this.blogService.saveUploadedImage(body.dataUri, body.filename);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Publish new article (Admin only)' })
  create(@Body() dto: CreateArticleDto) {
    return this.blogService.create(dto);
  }

  @Put(':slug')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update existing article (Admin only)' })
  update(@Param('slug') slug: string, @Body() dto: UpdateArticleDto) {
    return this.blogService.update(slug, dto);
  }

  @Delete(':slug')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete article (Admin only)' })
  remove(@Param('slug') slug: string) {
    return this.blogService.remove(slug);
  }
}
