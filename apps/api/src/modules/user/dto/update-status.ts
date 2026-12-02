import { IsIn, IsNotEmpty, IsNumber } from "class-validator";

export class UpdateStatusDto {
  @IsNumber()
  @IsIn([1, 2])
  @IsNotEmpty()
  status: number;
}