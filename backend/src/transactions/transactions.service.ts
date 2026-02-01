import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  Transaction,
  TransactionDocument,
} from './schemas/transaction.schema';
import { CreateTransactionDto } from './dto/create-transaction.dto';
import { RedisService } from '../redis/redis.service';
import { WebSocketGateway } from '../websocket/websocket.gateway';
import { OrdersService } from '../orders/orders.service';
import { PaginationDto, PaginatedResponse } from '../common/dto/pagination.dto';

@Injectable()
export class TransactionsService {
  constructor(
    @InjectModel(Transaction.name)
    private transactionModel: Model<TransactionDocument>,
    private readonly redisService: RedisService,
    private readonly websocketGateway: WebSocketGateway,
    private readonly ordersService: OrdersService,
  ) {}

  async create(
    createTransactionDto: CreateTransactionDto,
  ): Promise<Transaction> {
    const { orderId, amount, cashReceived = 0, paymentMethod, ...rest } =
      createTransactionDto;

    // Verify order exists and get order details
    const order = await this.ordersService.findOne(orderId);

    if (order.status === 'completed') {
      throw new BadRequestException('Order is already completed');
    }

    if (order.status === 'cancelled') {
      throw new BadRequestException('Cannot process transaction for cancelled order');
    }

    // Calculate change for cash payments
    let change = 0;
    if (paymentMethod === 'cash' && cashReceived > 0) {
      if (cashReceived < amount) {
        throw new BadRequestException('Insufficient cash received');
      }
      change = cashReceived - amount;
    }

    // Generate transaction number
    const transactionNumber = await this.generateTransactionNumber(
      createTransactionDto.branchId,
    );

    const transaction = new this.transactionModel({
      transactionNumber,
      orderId,
      amount,
      paymentMethod,
      cashReceived,
      change,
      status: 'completed',
      completedAt: new Date(),
      ...rest,
    });

    const savedTransaction = await transaction.save();

    // Update order status to completed
    await this.ordersService.updateStatus(orderId, {
      status: 'completed',
      notes: `Transaction ${transactionNumber} completed`,
    });

    await this.invalidateCache(createTransactionDto.branchId);

    // Publish Redis event
    await this.redisService.publish('transactions', {
      type: 'created',
      data: savedTransaction,
    });

    // Emit WebSocket event
    this.websocketGateway.emitToBranch(
      createTransactionDto.branchId,
      'transaction:created',
      savedTransaction,
    );

    return savedTransaction;
  }

  async findAll(
    branchId?: string,
    paginationDto?: PaginationDto,
  ): Promise<PaginatedResponse<Transaction>> {
    const { page = 1, limit = 10, sortBy = 'createdAt', sortOrder = 'desc' } =
      paginationDto || {};
    const skip = (page - 1) * limit;

    const query = branchId ? { branchId } : {};
    const [data, total] = await Promise.all([
      this.transactionModel
        .find(query)
        .populate('orderId')
        .populate('branchId')
        .populate('cashierId')
        .sort({ [sortBy]: sortOrder === 'asc' ? 1 : -1 })
        .skip(skip)
        .limit(limit)
        .exec(),
      this.transactionModel.countDocuments(query).exec(),
    ]);

    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOne(id: string): Promise<Transaction> {
    const transaction = await this.transactionModel
      .findById(id)
      .populate('orderId')
      .populate('branchId')
      .populate('cashierId')
      .exec();

    if (!transaction) {
      throw new NotFoundException(`Transaction with ID ${id} not found`);
    }

    return transaction;
  }

  private async generateTransactionNumber(branchId: string): Promise<string> {
    const date = new Date();
    const dateStr = date.toISOString().slice(0, 10).replace(/-/g, '');
    const branchCode = branchId.slice(-4).toUpperCase();
    const count = await this.transactionModel
      .countDocuments({
        branchId,
        createdAt: {
          $gte: new Date(date.setHours(0, 0, 0, 0)),
          $lt: new Date(date.setHours(23, 59, 59, 999)),
        },
      })
      .exec();

    return `TXN-${branchCode}-${dateStr}-${String(count + 1).padStart(4, '0')}`;
  }

  private async invalidateCache(branchId: string) {
    await this.redisService.del(`transactions:branch:${branchId}:*`);
  }
}
