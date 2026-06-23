import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../core/prisma/prisma.service';
import { Document } from '@prisma/client';

interface CreateDocumentData {
  filename: string;
  filePath: string;
}

@Injectable()
export class DocumentsService {
  constructor(private prisma: PrismaService) {}

  async findAll(organizationId: string): Promise<Document[]> {
    return this.prisma.document.findMany({
      where: { organizationId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string, organizationId: string): Promise<Document> {
    const doc = await this.prisma.document.findFirst({
      where: { id, organizationId },
    });

    if (!doc) {
      throw new NotFoundException('Document not found');
    }

    return doc;
  }

  async create(
    data: CreateDocumentData,
    organizationId: string,
    userId: string,
  ): Promise<Document> {
    return this.prisma.document.create({
      data: {
        filename: data.filename,
        filePath: data.filePath,
        organizationId,
        createdBy: userId,
        status: 'PROCESSING',
      },
    });
  }

  async delete(id: string, organizationId: string): Promise<Document> {
    return this.prisma.document.delete({
      where: {
        id,
        organizationId,
      },
    });
  }
}
