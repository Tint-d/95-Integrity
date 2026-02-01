import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseInterceptors,
} from '@nestjs/common';
import { InventoryService } from './inventory.service';
import { CreateInventoryDto, InventoryMovementDto } from './dto/create-inventory.dto';
import { TransformInterceptor } from '../common/interceptors/transform.interceptor';

@Controller('inventory')
@UseInterceptors(TransformInterceptor)
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  @Post()
  create(@Body() createInventoryDto: CreateInventoryDto) {
    return this.inventoryService.create(createInventoryDto);
  }

  @Get('branch/:branchId')
  findByBranch(@Param('branchId') branchId: string) {
    return this.inventoryService.findByBranch(branchId);
  }

  @Get('product/:productId')
  findByProduct(
    @Param('productId') productId: string,
    @Query('branchId') branchId?: string,
  ) {
    return this.inventoryService.findByProduct(productId, branchId);
  }

  @Get(':productId/:branchId')
  findOne(
    @Param('productId') productId: string,
    @Param('branchId') branchId: string,
  ) {
    return this.inventoryService.findOne(productId, branchId);
  }

  @Post('movement')
  updateQuantity(@Body() movementDto: InventoryMovementDto) {
    return this.inventoryService.updateQuantity(movementDto);
  }

  @Post('reserve')
  reserveQuantity(
    @Body()
    body: {
      productId: string;
      branchId: string;
      quantity: number;
    },
  ) {
    return this.inventoryService.reserveQuantity(
      body.productId,
      body.branchId,
      body.quantity,
    );
  }

  @Post('release')
  releaseReservation(
    @Body()
    body: {
      productId: string;
      branchId: string;
      quantity: number;
    },
  ) {
    return this.inventoryService.releaseReservation(
      body.productId,
      body.branchId,
      body.quantity,
    );
  }
}
