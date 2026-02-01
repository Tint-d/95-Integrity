import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema } from 'mongoose';

export type OrderDocument = Order & Document;

@Schema({ _id: false })
export class OrderItem {
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Product', required: true })
  productId: string;

  @Prop({ required: true })
  productName: string;

  @Prop({ required: true, type: Number, min: 0 })
  quantity: number;

  @Prop({ required: true, type: Number, min: 0 })
  unitPrice: number;

  @Prop({ type: Number, min: 0, default: 0 })
  discount: number;

  @Prop({ required: true, type: Number, min: 0 })
  subtotal: number;
}

const OrderItemSchema = SchemaFactory.createForClass(OrderItem);

@Schema({ timestamps: true })
export class Order {
  @Prop({ required: true, unique: true })
  orderNumber: string;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Branch', required: true })
  branchId: string;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User' })
  cashierId: string;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User' })
  customerId: string;

  @Prop({ type: [OrderItemSchema], required: true })
  items: OrderItem[];

  @Prop({ type: Number, required: true, min: 0 })
  subtotal: number;

  @Prop({ type: Number, min: 0, default: 0 })
  tax: number;

  @Prop({ type: Number, min: 0, default: 0 })
  discount: number;

  @Prop({ type: Number, required: true, min: 0 })
  total: number;

  @Prop({
    type: String,
    enum: ['pending', 'processing', 'completed', 'cancelled', 'refunded'],
    default: 'pending',
  })
  status: string;

  @Prop({
    type: String,
    enum: ['cash', 'card', 'mobile', 'mixed'],
    default: 'cash',
  })
  paymentMethod: string;

  @Prop({ type: String })
  notes: string;

  @Prop({ type: Date })
  completedAt: Date;

  @Prop({ type: Date })
  cancelledAt: Date;
}

export const OrderSchema = SchemaFactory.createForClass(Order);

// Indexes
OrderSchema.index({ orderNumber: 1 }, { unique: true });
OrderSchema.index({ branchId: 1, createdAt: -1 });
OrderSchema.index({ cashierId: 1 });
OrderSchema.index({ customerId: 1 });
OrderSchema.index({ status: 1 });
OrderSchema.index({ createdAt: -1 });
