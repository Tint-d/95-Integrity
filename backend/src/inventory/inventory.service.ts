import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Inventory, InventoryDocument } from './schemas/inventory.schema';
import {
  CreateInventoryDto,
  InventoryMovementDto,
} from './dto/create-inventory.dto';
import { RedisService } from '../redis/redis.service';
import { WebSocketGateway } from '../websocket/websocket.gateway';

@Injectable()
export class InventoryService {
  constructor(
    @InjectModel(Inventory.name)
    private inventoryModel: Model<InventoryDocument>,
    private readonly redisService: RedisService,
    private readonly websocketGateway: WebSocketGateway,
  ) {}

  async create(createInventoryDto: CreateInventoryDto): Promise<Inventory> {
    try {
      const inventory = new this.inventoryModel({
        ...createInventoryDto,
        quantity: createInventoryDto.quantity || 0,
        reservedQuantity: createInventoryDto.reservedQuantity || 0,
      });
      const saved = await inventory.save();

      await this.invalidateCache(saved.branchId, saved.productId);
      this.websocketGateway.emitToBranch(
        saved.branchId,
        'inventory:created',
        saved,
      );

      return saved;
    } catch (error: unknown) {
      if (error && typeof error === 'object' && 'code' in error && error.code === 11000) {
        throw new BadRequestException(
          'Inventory record already exists for this product and branch',
        );
      }
      throw error;
    }
  }

  async findByBranch(branchId: string): Promise<Inventory[]> {
    const cacheKey = `inventory:branch:${branchId}`;
    const cached = await this.redisService.get<Inventory[]>(cacheKey);

    if (cached) {
      return cached;
    }

    const inventory = await this.inventoryModel
      .find({ branchId })
      .populate('productId')
      .exec();

    await this.redisService.set(cacheKey, inventory, 300);
    return inventory;
  }

  async findByProduct(
    productId: string,
    branchId?: string,
  ): Promise<Inventory[]> {
    const query: any = { productId };
    if (branchId) {
      query.branchId = branchId;
    }

    const inventory = await this.inventoryModel.find(query).exec();
    return inventory;
  }

  async findOne(productId: string, branchId: string): Promise<Inventory> {
    const cacheKey = `inventory:${productId}:${branchId}`;
    const cached = await this.redisService.get<Inventory>(cacheKey);

    if (cached) {
      return cached;
    }

    const inventory = await this.inventoryModel
      .findOne({ productId, branchId })
      .populate('productId')
      .exec();

    if (!inventory) {
      throw new NotFoundException(
        `Inventory not found for product ${productId} in branch ${branchId}`,
      );
    }

    await this.redisService.set(cacheKey, inventory, 300);
    return inventory;
  }

  async updateQuantity(movementDto: InventoryMovementDto): Promise<Inventory> {
    const { productId, branchId, quantity, type, note, fromBranchId } =
      movementDto;

    let inventory = await this.inventoryModel
      .findOne({ productId, branchId })
      .exec();

    if (!inventory) {
      // Create inventory record if it doesn't exist
      inventory = new this.inventoryModel({
        productId,
        branchId,
        quantity: 0,
        reservedQuantity: 0,
      });
    }

    const oldQuantity = inventory.quantity;

    // Handle different movement types
    switch (type) {
      case 'in':
        inventory.quantity += Math.abs(quantity);
        break;
      case 'out':
        const availableQty = inventory.quantity - inventory.reservedQuantity;
        if (availableQty < Math.abs(quantity)) {
          throw new BadRequestException('Insufficient inventory');
        }
        inventory.quantity -= Math.abs(quantity);
        break;
      case 'adjustment':
        inventory.quantity = quantity;
        break;
      case 'transfer': {
        if (fromBranchId) {
          // Decrease from source branch
          const sourceInventory = await this.inventoryModel
            .findOne({ productId, branchId: fromBranchId })
            .exec();
          if (!sourceInventory || sourceInventory.quantity < quantity) {
            throw new BadRequestException(
              'Insufficient inventory in source branch',
            );
          }
          sourceInventory.quantity -= quantity;
          await sourceInventory.save();
          await this.invalidateCache(fromBranchId, productId);
        }
        inventory.quantity += quantity;
        break;
      }
    }

    inventory.lastMovementType = type;
    inventory.lastMovementDate = new Date();
    inventory.lastMovementNote = note || '';

    const updated = await inventory.save();

    await this.invalidateCache(branchId, productId);
    if (fromBranchId) {
      await this.invalidateCache(fromBranchId, productId);
    }

    // Publish Redis event
    await this.redisService.publish('inventory', {
      type: 'movement',
      productId,
      branchId,
      oldQuantity,
      newQuantity: updated.quantity,
      movementType: type,
    });

    // Emit WebSocket event
    this.websocketGateway.emitToBranch(branchId, 'inventory:updated', updated);

    return updated;
  }

  async reserveQuantity(
    productId: string,
    branchId: string,
    quantity: number,
  ): Promise<Inventory> {
    const inventory = await this.inventoryModel
      .findOne({ productId, branchId })
      .exec();
    if (!inventory) {
      throw new NotFoundException(
        `Inventory not found for product ${productId} in branch ${branchId}`,
      );
    }

    const available = inventory.quantity - inventory.reservedQuantity;
    if (available < quantity) {
      throw new BadRequestException('Insufficient available inventory');
    }

    inventory.reservedQuantity += quantity;
    const updated = await inventory.save();

    await this.invalidateCache(branchId, productId);
    return updated;
  }

  async releaseReservation(
    productId: string,
    branchId: string,
    quantity: number,
  ): Promise<Inventory> {
    const inventory = await this.inventoryModel
      .findOne({ productId, branchId })
      .exec();
    if (!inventory) {
      throw new NotFoundException(
        `Inventory not found for product ${productId} in branch ${branchId}`,
      );
    }

    if (inventory.reservedQuantity < quantity) {
      throw new BadRequestException('Cannot release more than reserved');
    }

    inventory.reservedQuantity -= quantity;
    const updated = await inventory.save();

    await this.invalidateCache(branchId, productId);
    return updated;
  }

  private async invalidateCache(branchId: string, productId?: string) {
    await this.redisService.del(`inventory:branch:${branchId}`);
    if (productId) {
      await this.redisService.del(`inventory:${productId}:${branchId}`);
    }
  }
}
