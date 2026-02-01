import {
  IsString,
  IsNotEmpty,
  IsNumber,
  IsEnum,
  IsOptional,
  IsObject,
  Min,
} from 'class-validator';

export class CreateTransactionDto {
  @IsString()
  @IsNotEmpty()
  orderId: string;

  @IsString()
  @IsNotEmpty()
  branchId: string;

  @IsString()
  @IsOptional()
  cashierId?: string;

  @IsNumber()
  @Min(0)
  amount: number;

  @IsEnum(['cash', 'card', 'mobile', 'mixed'])
  paymentMethod: string;

  @IsNumber()
  @Min(0)
  @IsOptional()
  cashReceived?: number;

  @IsObject()
  @IsOptional()
  paymentDetails?: {
    cardLast4?: string;
    cardType?: string;
    transactionId?: string;
    [key: string]: any;
  };

  @IsString()
  @IsOptional()
  notes?: string;
}
