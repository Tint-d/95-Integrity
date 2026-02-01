import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Order, OrderDocument, OrderItem } from './schemas/order.schema';
import { CreateOrderDto, UpdateOrderStatusDto } from './dto/create-order.dto';
import { RedisService } from '../redis/redis.service';
import { WebSocketGateway } from '../websocket/websocket.gateway';
import { InventoryService } from '../inventory/inventory.service';
import { ProductsService } from '../products/products.service';
import { PaginationDto, PaginatedResponse } from '../common/dto/pagination.dto';

@Injectable()
export class OrdersService {
  constructor(
    @InjectModel(Order.name) private orderModel: Model<OrderDocument>,
    private readonly redisService: RedisService,
    private readonly websocketGateway: WebSocketGateway,
    private readonly inventoryService: InventoryService,
    private readonly productsService: ProductsService,
  ) {}

  async create(createOrderDto: CreateOrderDto): Promise<Order> {
    const { branchId, items, tax = 0, discount = 0, ...rest } = createOrderDto;

    // Validate products and calculate totals
    const orderItems: OrderItem[] = [];
    let subtotal = 0;

    for (const item of items) {
      const product = await this.productsService.findOne(item.productId);

      // Check inventory if product tracks inventory
      if (product.trackInventory) {
        const inventory = await this.inventoryService.findOne(
          item.productId,
          branchId,
        );
        const available =
          inventory.quantity - inventory.reservedQuantity;
        if (available < item.quantity) {
          throw new BadRequestException(
            `Insufficient inventory for product ${product.name}`,
          );
        }

        // Reserve inventory
        await this.inventoryService.reserveQuantity(
          item.productId,
          branchId,
          item.quantity,
        );
      }

      const itemDiscount = item.discount || 0;
      const itemSubtotal =
        (product.price * item.quantity - itemDiscount);
      subtotal += itemSubtotal;

      orderItems.push({
        productId: item.productId,
        productName: product.name,
        quantity: item.quantity,
        unitPrice: product.price,
        discount: itemDiscount,
        subtotal: itemSubtotal,
      });
    }

    const total = subtotal + tax - discount;

    // Generate order number
    const orderNumber = await this.generateOrderNumber(branchId);

    const order = new this.orderModel({
      orderNumber,
      branchId,
      items: orderItems,
      subtotal,
      tax,
      discount,
      total,
      status: 'pending',
      ...rest,
    });

    const savedOrder = await order.save();

    // Invalidate cache
    await this.invalidateCache(branchId);

    // Publish Redis event
    await this.redisService.publish('orders', {
      type: 'created',
      data: savedOrder,
    });

    // Emit WebSocket event
    this.websocketGateway.emitToBranch(branchId, 'order:created', savedOrder);

    return savedOrder;
  }

  async findAll(
    branchId?: string,
    paginationDto?: PaginationDto,
  ): Promise<PaginatedResponse<Order>> {
    const { page = 1, limit = 10, sortBy = 'createdAt', sortOrder = 'desc' } =
      paginationDto || {};
    const skip = (page - 1) * limit;

    const query = branchId ? { branchId } : {};
    const [data, total] = await Promise.all([
      this.orderModel
        .find(query)
        .populate('branchId')
        .populate('cashierId')
        .populate('customerId')
        .sort({ [sortBy]: sortOrder === 'asc' ? 1 : -1 })
        .skip(skip)
        .limit(limit)
        .exec(),
      this.orderModel.countDocuments(query).exec(),
    ]);

    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOne(id: string): Promise<Order> {
    const order = await this.orderModel
      .findById(id)
      .populate('branchId')
      .populate('cashierId')
      .populate('customerId')
      .exec();

    if (!order) {
      throw new NotFoundException(`Order with ID ${id} not found`);
    }

    return order;
  }

  async updateStatus(
    id: string,
    updateStatusDto: UpdateOrderStatusDto,
  ): Promise<Order> {
    const order = await this.orderModel.findById(id).exec();

    if (!order) {
      throw new NotFoundException(`Order with ID ${id} not found`);
    }

    const { status, notes } = updateStatusDto;

    // Handle status transitions
    if (status === 'completed' && order.status !== 'completed') {
      // Release reserved inventory and update actual inventory
      for (const item of order.items) {
        const product = await this.productsService.findOne(item.productId);
        if (product.trackInventory) {
          // Release reservation
          await this.inventoryService.releaseReservation(
            item.productId,
            order.branchId,
            item.quantity,
          );
          // Deduct from inventory
          await this.inventoryService.updateQuantity({
            productId: item.productId,
            branchId: order.branchId,
            quantity: item.quantity,
            type: 'out',
            note: `Order ${order.orderNumber}`,
          });
        }
      }
      order.completedAt = new Date();
    } else if (status === 'cancelled' && order.status !== 'cancelled') {
      // Release reserved inventory
      for (const item of order.items) {
        const product = await this.productsService.findOne(item.productId);
        if (product.trackInventory) {
          await this.inventoryService.releaseReservation(
            item.productId,
            order.branchId,
            item.quantity,
          );
        }
      }
      order.cancelledAt = new Date();
    }

    order.status = status;
    if (notes) {
      order.notes = notes;
    }

    const updated = await order.save();

    await this.invalidateCache(order.branchId);

    // Publish Redis event
    await this.redisService.publish('orders', {
      type: 'status_updated',
      data: updated,
    });

    // Emit WebSocket event
    this.websocketGateway.emitToBranch(
      order.branchId,
      'order:status_updated',
      updated,
    );

    return updated;
  }

  private async generateOrderNumber(branchId: string): Promise<string> {
    const date = new Date();
    const dateStr = date.toISOString().slice(0, 10).replace(/-/g, '');
    const branchCode = branchId.slice(-4).toUpperCase();
    const count = await this.orderModel
      .countDocuments({
        branchId,
        createdAt: {
          $gte: new Date(date.setHours(0, 0, 0, 0)),
          $lt: new Date(date.setHours(23, 59, 59, 999)),
        },
      })
      .exec();

    return `ORD-${branchCode}-${dateStr}-${String(count + 1).padStart(4, '0')}`;
  }

  private async invalidateCache(branchId: string) {
    await this.redisService.del(`orders:branch:${branchId}:*`);
  }
}
