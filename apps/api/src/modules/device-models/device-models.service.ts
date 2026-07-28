import { Injectable, NotFoundException } from '@nestjs/common';

import type { PaginationDto } from '../../common/dto/pagination.dto';
import { PrismaService } from '../../database/prisma.service';

import type { CreateDeviceModelDto } from './dto/create-device-model.dto';

@Injectable()
export class DeviceModelsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(organizationId: string, dto: CreateDeviceModelDto) {
    return this.prisma.deviceModel.create({
      data: { organizationId, ...dto },
    });
  }

  async findAll(organizationId: string, pagination: PaginationDto) {
    const [items, totalItems] = await Promise.all([
      this.prisma.deviceModel.findMany({
        where: { organizationId, isActive: true },
        orderBy: { manufacturer: 'asc' },
        skip: pagination.skip,
        take: pagination.take,
      }),
      this.prisma.deviceModel.count({ where: { organizationId, isActive: true } }),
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
    const deviceModel = await this.prisma.deviceModel.findFirst({
      where: { id, organizationId },
    });

    if (!deviceModel) {
      throw new NotFoundException(`Device model ${id} not found`);
    }

    return deviceModel;
  }

  async update(organizationId: string, id: string, dto: Partial<CreateDeviceModelDto>) {
    await this.findOneOrThrow(organizationId, id);
    return this.prisma.deviceModel.update({ where: { id }, data: dto });
  }

  async deactivate(organizationId: string, id: string) {
    await this.findOneOrThrow(organizationId, id);
    return this.prisma.deviceModel.update({ where: { id }, data: { isActive: false } });
  }
}
