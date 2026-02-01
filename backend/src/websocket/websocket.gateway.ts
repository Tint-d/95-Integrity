import {
  WebSocketGateway as WSGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayInit,
  OnGatewayConnection,
  OnGatewayDisconnect,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';
import { RedisService } from '../redis/redis.service';

@WSGateway({
  cors: {
    origin: '*',
    credentials: true,
  },
  namespace: '/pos',
})
export class WebSocketGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(WebSocketGateway.name);

  constructor(private readonly redisService: RedisService) {}

  afterInit(server: Server) {
    this.logger.log('WebSocket Gateway initialized');
    this.setupRedisSubscriptions();
  }

  handleConnection(client: Socket) {
    this.logger.log(`Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected: ${client.id}`);
  }

  private setupRedisSubscriptions() {
    // Subscribe to branch-specific events
    this.redisService.psubscribe('branch:*', (message, channel) => {
      const branchId = channel.split(':')[1];
      this.server.to(`branch:${branchId}`).emit('update', message);
    });

    // Subscribe to order events
    this.redisService.subscribe('orders', (message) => {
      this.server.emit('order:update', message);
    });

    // Subscribe to inventory events
    this.redisService.subscribe('inventory', (message) => {
      this.server.emit('inventory:update', message);
    });

    // Subscribe to transaction events
    this.redisService.subscribe('transactions', (message) => {
      this.server.emit('transaction:update', message);
    });
  }

  @SubscribeMessage('join:branch')
  handleJoinBranch(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { branchId: string },
  ) {
    client.join(`branch:${data.branchId}`);
    this.logger.log(`Client ${client.id} joined branch ${data.branchId}`);
    return { event: 'joined', branchId: data.branchId };
  }

  @SubscribeMessage('leave:branch')
  handleLeaveBranch(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { branchId: string },
  ) {
    client.leave(`branch:${data.branchId}`);
    this.logger.log(`Client ${client.id} left branch ${data.branchId}`);
    return { event: 'left', branchId: data.branchId };
  }

  @SubscribeMessage('ping')
  handlePing(@ConnectedSocket() client: Socket) {
    return { event: 'pong', timestamp: new Date().toISOString() };
  }

  // Method to emit events to specific branch
  emitToBranch(branchId: string, event: string, data: any) {
    this.server.to(`branch:${branchId}`).emit(event, data);
  }

  // Method to emit events to all connected clients
  emitToAll(event: string, data: any) {
    this.server.emit(event, data);
  }
}
