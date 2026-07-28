import { Injectable, NotFoundException } from '@nestjs/common';

import type { PaginationDto } from '../../common/dto/pagination.dto';
import { PrismaService } from '../../database/prisma.service';
import { deviceWithModelInclude } from '../../database/prisma.types';

import type { CreateDeviceDto } from './dto/create-device.dto';

@Injectable()
export class DevicesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(organizationId: string, dto: CreateDeviceDto) {
    return this.prisma.device.create({
      data: { organizationId, ...dto },
      include: deviceWithModelInclude,
    });
  }

  async findAll(organizationId: string, pagination: PaginationDto) {
    const where = { organizationId };
    const [items, totalItems] = await Promise.all([
      this.prisma.device.findMany({
        where,
        include: deviceWithModelInclude,
        orderBy: { createdAt: 'desc' },
        skip: pagination.skip,
        take: pagination.take,
      }),
      this.prisma.device.count({ where }),
    ]);

    return {
      items,
      meta: {
        page: pagination.page,
        pageSize: pagination.pageSize,
        totalItems,
        totalPages: Math.ceil(totalItems / pagination.pageSize),
      },
    };
  }

  async findOneOrThrow(organizationId: string, id: string) {
    const device = await this.prisma.device.findFirst({
      where: { id, organizationId },
      include: deviceWithModelInclude,
    });

    if (!device) {
      throw new NotFoundException(`Device ${id} not found`);
    }

    return device;
  }

  async update(organizationId: string, id: string, dto: Partial<CreateDeviceDto>) {
    await this.findOneOrThrow(organizationId, id);
    return this.prisma.device.update({
      where: { id },
      data: dto,
      include: deviceWithModelInclude,
    });
  }
}
