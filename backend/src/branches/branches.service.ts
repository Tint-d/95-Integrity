import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Branch, BranchDocument } from './schemas/branch.schema';
import { CreateBranchDto } from './dto/create-branch.dto';
import { UpdateBranchDto } from './dto/update-branch.dto';
import { RedisService } from '../redis/redis.service';
import { WebSocketGateway } from '../websocket/websocket.gateway';
import { PaginationDto, PaginatedResponse } from '../common/dto/pagination.dto';

@Injectable()
export class BranchesService {
  constructor(
    @InjectModel(Branch.name) private branchModel: Model<BranchDocument>,
    private readonly redisService: RedisService,
    private readonly websocketGateway: WebSocketGateway,
  ) {}

  async create(createBranchDto: CreateBranchDto): Promise<Branch> {
    try {
      const branch = new this.branchModel(createBranchDto);
      const savedBranch = await branch.save();

      // Invalidate cache
      await this.redisService.del('branches:all');
      await this.redisService.del(`branch:${savedBranch._id}`);

      // Emit WebSocket event
      this.websocketGateway.emitToAll('branch:created', savedBranch);

      return savedBranch;
    } catch (error) {
      if (error.code === 11000) {
        throw new ConflictException('Branch code already exists');
      }
      throw error;
    }
  }

  async findAll(
    paginationDto: PaginationDto,
  ): Promise<PaginatedResponse<Branch>> {
    const { page = 1, limit = 10, sortBy = 'createdAt', sortOrder = 'desc' } =
      paginationDto;
    const skip = (page - 1) * limit;

    const cacheKey = `branches:all:${page}:${limit}:${sortBy}:${sortOrder}`;
    const cached = await this.redisService.get<PaginatedResponse<Branch>>(
      cacheKey,
    );

    if (cached) {
      return cached;
    }

    const [data, total] = await Promise.all([
      this.branchModel
        .find()
        .sort({ [sortBy]: sortOrder === 'asc' ? 1 : -1 })
        .skip(skip)
        .limit(limit)
        .exec(),
      this.branchModel.countDocuments().exec(),
    ]);

    const result: PaginatedResponse<Branch> = {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };

    await this.redisService.set(cacheKey, result, 300); // Cache for 5 minutes

    return result;
  }

  async findOne(id: string): Promise<Branch> {
    const cacheKey = `branch:${id}`;
    const cached = await this.redisService.get<Branch>(cacheKey);

    if (cached) {
      return cached;
    }

    const branch = await this.branchModel.findById(id).exec();
    if (!branch) {
      throw new NotFoundException(`Branch with ID ${id} not found`);
    }

    await this.redisService.set(cacheKey, branch, 300);
    return branch;
  }

  async update(id: string, updateBranchDto: UpdateBranchDto): Promise<Branch> {
    const branch = await this.branchModel
      .findByIdAndUpdate(id, updateBranchDto, { new: true })
      .exec();

    if (!branch) {
      throw new NotFoundException(`Branch with ID ${id} not found`);
    }

    // Invalidate cache
    await this.redisService.del('branches:all');
    await this.redisService.del(`branch:${id}`);

    // Publish Redis event
    await this.redisService.publish(`branch:${id}`, {
      type: 'updated',
      data: branch,
    });

    // Emit WebSocket event
    this.websocketGateway.emitToBranch(id, 'branch:updated', branch);

    return branch;
  }

  async remove(id: string): Promise<void> {
    const branch = await this.branchModel.findByIdAndDelete(id).exec();

    if (!branch) {
      throw new NotFoundException(`Branch with ID ${id} not found`);
    }

    // Invalidate cache
    await this.redisService.del('branches:all');
    await this.redisService.del(`branch:${id}`);

    // Emit WebSocket event
    this.websocketGateway.emitToAll('branch:deleted', { id });
  }
}
