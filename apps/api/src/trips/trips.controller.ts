import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UsePipes,
} from "@nestjs/common";
import {
  CreateTripDto,
  CreateTripSchema,
  UpdateTripDto,
  UpdateTripSchema,
} from "@deep-trip/shared";
import { ZodValidationPipe } from "../common/pipes/zod-validation.pipe";
import { TripsService } from "./trips.service";

@Controller("trips")
export class TripsController {
  constructor(private readonly tripsService: TripsService) {}

  @Post()
  @UsePipes(new ZodValidationPipe(CreateTripSchema))
  create(@Body() dto: CreateTripDto) {
    return this.tripsService.create(dto);
  }

  @Get()
  findAll() {
    return this.tripsService.findAll();
  }

  @Get(":id")
  findOne(@Param("id", ParseUUIDPipe) id: string) {
    return this.tripsService.findOne(id);
  }

  @Patch(":id")
  @UsePipes(new ZodValidationPipe(UpdateTripSchema))
  update(@Param("id", ParseUUIDPipe) id: string, @Body() dto: UpdateTripDto) {
    return this.tripsService.update(id, dto);
  }

  @Delete(":id")
  remove(@Param("id", ParseUUIDPipe) id: string) {
    return this.tripsService.remove(id);
  }
}
