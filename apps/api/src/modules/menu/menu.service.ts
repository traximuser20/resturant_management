import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { PrismaService } from '../../prisma/prisma.service.js';

const IMAGE_EXTENSIONS: Record<string, string> = {
  jpg: 'jpg',
  jpeg: 'jpg',
  png: 'png',
  webp: 'webp',
  svg: 'svg',
  gif: 'gif',
};

@Injectable()
export class MenuService {
  private readonly bucket: string;

  constructor(
    private prisma: PrismaService,
    private readonly s3: S3Client,
    private readonly config: ConfigService,
  ) {
    this.bucket = this.config.get<string>('S3_BUCKET') || 'restaurant';
  }

  // Categories
  listCategories(restaurantId: string) {
    return this.prisma.category.findMany({
      where: { restaurantId },
      orderBy: { sortOrder: 'asc' },
    });
  }
  createCategory(restaurantId: string, data: any) {
    return this.prisma.category.create({ data: { ...data, restaurantId } });
  }
  async updateCategory(restaurantId: string, id: string, data: any) {
    const c = await this.prisma.category.findFirst({
      where: { id, restaurantId },
    });
    if (!c) throw new NotFoundException();
    return this.prisma.category.update({ where: { id }, data });
  }
  async deleteCategory(restaurantId: string, id: string) {
    const c = await this.prisma.category.findFirst({
      where: { id, restaurantId },
    });
    if (!c) throw new NotFoundException();
    return this.prisma.category.delete({ where: { id } });
  }

  // Items
  listItems(restaurantId: string, categoryId?: string) {
    return this.prisma.menuItem.findMany({
      where: { restaurantId, ...(categoryId ? { categoryId } : {}) },
      include: {
        variants: true,
        modifierGroups: { include: { modifiers: true } },
      },
    });
  }
  createItem(restaurantId: string, data: any) {
    return this.prisma.menuItem.create({ data: { ...data, restaurantId } });
  }
  async updateItem(restaurantId: string, id: string, data: any) {
    const i = await this.prisma.menuItem.findFirst({
      where: { id, restaurantId },
    });
    if (!i) throw new NotFoundException();
    return this.prisma.menuItem.update({ where: { id }, data });
  }
  async deleteItem(restaurantId: string, id: string) {
    const i = await this.prisma.menuItem.findFirst({
      where: { id, restaurantId },
    });
    if (!i) throw new NotFoundException();
    return this.prisma.menuItem.delete({ where: { id } });
  }
  async toggleAvailability(
    restaurantId: string,
    id: string,
    isAvailable: boolean,
  ) {
    const i = await this.prisma.menuItem.findFirst({
      where: { id, restaurantId },
    });
    if (!i) throw new NotFoundException();
    return this.prisma.menuItem.update({
      where: { id },
      data: { isAvailable },
    });
  }

  async createUploadUrl(restaurantId: string, menuItemId: string, contentType: string) {
    const item = await this.prisma.menuItem.findFirst({
      where: { id: menuItemId, restaurantId },
    });
    if (!item) throw new NotFoundException();
    const ext = IMAGE_EXTENSIONS[(contentType.split('/')[1] || 'jpg').toLowerCase()] || 'jpg';
    const key = `menu/${restaurantId}/${menuItemId}/${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${ext}`;
    const command = new PutObjectCommand({ Bucket: this.bucket, Key: key, ContentType: contentType });
    const url = await getSignedUrl(this.s3, command, { expiresIn: 300 });
    return { uploadUrl: url, key, expiresIn: 300 };
  }
}
