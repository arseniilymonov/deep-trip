import {
  ArgumentMetadata,
  BadRequestException,
  PipeTransform,
} from "@nestjs/common";
import z, { ZodType } from "zod";

export class ZodValidationPipe implements PipeTransform {
  constructor(private readonly schema: ZodType) {}

  transform(value: unknown, metadata: ArgumentMetadata) {
    if (metadata.type !== "body") {
      return value;
    }

    const parsed = this.schema.safeParse(value);

    if (!parsed.success) {
      const { formErrors, fieldErrors } = z.flattenError(parsed.error);

      throw new BadRequestException({
        message: "Validation failed",
        formErrors,
        errors: fieldErrors,
      });
    }

    return parsed.data;
  }
}
