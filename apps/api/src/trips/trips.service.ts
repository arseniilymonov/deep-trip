import { Injectable, NotFoundException } from "@nestjs/common";
import { CreateTripDto, UpdateTripDto } from "@deep-trip/shared";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class TripsService {
  constructor(private readonly prisma: PrismaService) {}

  private async getOrCreateDevUserId(): Promise<string> {
    const devUser = await this.prisma.user.upsert({
      where: { email: "dev@tripboard.local" },
      update: {},
      create: {
        email: "dev@tripboard.local",
        passwordHash: "dev-placeholder-hash",
        name: "Steampunk Explorer",
      },
    });

    return devUser.id;
  }

  async create(dto: CreateTripDto) {
    const userId = await this.getOrCreateDevUserId();

    return this.prisma.trip.create({
      data: {
        title: dto.title,
        destination: dto.destination,
        startDate: dto.startDate,
        endDate: dto.endDate,
        budgetLimit: dto.budgetLimit,
        currency: dto.currency,
        userId,
      },
    });
  }

  async findAll() {
    const userId = await this.getOrCreateDevUserId();

    return this.prisma.trip.findMany({
      where: { userId },
      orderBy: { startDate: "asc" },
    });
  }

  async findOne(id: string) {
    const trip = await this.prisma.trip.findUnique({
      where: { id },
      include: {
        days: {
          orderBy: { dayNumber: "asc" },
          include: {
            activities: {
              orderBy: { order: "asc" },
            },
          },
        },
      },
    });

    if (!trip) {
      throw new NotFoundException("Trip with ID `${id}` not found");
    }

    return trip;
  }

  async update(id: string, dto: UpdateTripDto) {
    await this.findOne(id);

    return this.prisma.trip.update({
      where: { id },
      data: dto,
    });
  }

  async remove(id: string) {
    await this.findOne(id);

    return this.prisma.trip.delete({
      where: { id },
    });
  }
}
