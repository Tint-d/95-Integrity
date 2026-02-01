import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Product, ProductDocument } from './schemas/product.schema';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { RedisService } from '../redis/redis.service';
import { WebSocketGateway } from '../websocket/websocket.gateway';
import { PaginationDto, PaginatedResponse } from '../common/dto/pagination.dto';

@Injectable()
export class ProductsService {
  constructor(
    @InjectModel(Product.name) private productModel: Model<ProductDocument>,
    private readonly redisService: RedisService,
    private readonly websocketGateway: WebSocketGateway,
  ) {}

  async create(createProductDto: CreateProductDto): Promise<Product> {
    try {
      const product = new this.productModel(createProductDto);
      const savedProduct = await product.save();

      await this.invalidateCache(savedProduct.branchId);
      this.websocketGateway.emitToAll('product:created', savedProduct);

      return savedProduct;
    } catch (error) {
      if (error.code === 11000) {
        throw new ConflictException('Product SKU already exists');
      }
      throw error;
    }
  }

  async findAll(
    branchId?: string,
    paginationDto?: PaginationDto,
  ): Promise<PaginatedResponse<Product>> {
    const { page = 1, limit = 10, sortBy = 'createdAt', sortOrder = 'desc' } =
      paginationDto || {};
    const skip = (page - 1) * limit;

    const cacheKey = `products:${branchId || 'all'}:${page}:${limit}:${sortBy}:${sortOrder}`;
    const cached = await this.redisService.get<PaginatedResponse<Product>>(
      cacheKey,
    );

    if (cached) {
      return cached;
    }

    const query = branchId ? { branchId } : {};
    const [data, total] = await Promise.all([
      this.productModel
        .find(query)
        .sort({ [sortBy]: sortOrder === 'asc' ? 1 : -1 })
        .skip(skip)
        .limit(limit)
        .exec(),
      this.productModel.countDocuments(query).exec(),
    ]);

    const result: PaginatedResponse<Product> = {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };

    await this.redisService.set(cacheKey, result, 300);
    return result;
  }

  async findOne(id: string): Promise<Product> {
    const cacheKey = `product:${id}`;
    const cached = await this.redisService.get<Product>(cacheKey);

    if (cached) {
      return cached;
    }

    const product = await this.productModel.findById(id).exec();
    if (!product) {
      throw new NotFoundException(`Product with ID ${id} not found`);
    }

    await this.redisService.set(cacheKey, product, 300);
    return product;
  }

  async update(id: string, updateProductDto: UpdateProductDto): Promise<Product> {
    const product = await this.productModel
      .findByIdAndUpdate(id, updateProductDto, { new: true })
      .exec();

    if (!product) {
      throw new NotFoundException(`Product with ID ${id} not found`);
    }

    await this.invalidateCache(product.branchId);
    await this.redisService.publish('products', {
      type: 'updated',
      data: product,
    });

    this.websocketGateway.emitToAll('product:updated', product);
    return product;
  }

  async remove(id: string): Promise<void> {
    const product = await this.productModel.findById(id).exec();
    if (!product) {
      throw new NotFoundException(`Product with ID ${id} not found`);
    }

    await this.productModel.findByIdAndDelete(id).exec();
    await this.invalidateCache(product.branchId);

    this.websocketGateway.emitToAll('product:deleted', { id });
  }

  private async invalidateCache(branchId?: string) {
    await this.redisService.del(`products:${branchId || 'all'}:*`);
    await this.redisService.del('products:all:*');
  }
}
