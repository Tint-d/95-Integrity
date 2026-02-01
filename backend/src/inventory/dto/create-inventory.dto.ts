import {
  IsString,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsEnum,
  Min,
} from 'class-validator';

export class CreateInventoryDto {
  @IsString()
  @IsNotEmpty()
  productId: string;

  @IsString()
  @IsNotEmpty()
  branchId: string;

  @IsNumber()
  @Min(0)
  @IsOptional()
  quantity?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  reservedQuantity?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  reorderPoint?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  maxStock?: number;
}

export class UpdateInventoryDto {
  @IsNumber()
  @Min(0)
  @IsOptional()
  quantity?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  reservedQuantity?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  reorderPoint?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  maxStock?: number;
}

export class InventoryMovementDto {
  @IsString()
  @IsNotEmpty()
  productId: string;

  @IsString()
  @IsNotEmpty()
  branchId: string;

  @IsNumber()
  quantity: number;

  @IsEnum(['in', 'out', 'adjustment', 'transfer'])
  type: 'in' | 'out' | 'adjustment' | 'transfer';

  @IsString()
  @IsOptional()
  note?: string;

  @IsString()
  @IsOptional()
  fromBranchId?: string; // For transfers
}
