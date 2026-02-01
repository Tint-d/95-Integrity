import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema } from 'mongoose';

export type TransactionDocument = Transaction & Document;

@Schema({ timestamps: true })
export class Transaction {
  @Prop({ required: true, unique: true })
  transactionNumber: string;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Order', required: true })
  orderId: string;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Branch', required: true })
  branchId: string;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User' })
  cashierId: string;

  @Prop({ type: Number, required: true, min: 0 })
  amount: number;

  @Prop({
    type: String,
    enum: ['cash', 'card', 'mobile', 'mixed'],
    required: true,
  })
  paymentMethod: string;

  @Prop({
    type: String,
    enum: ['pending', 'completed', 'failed', 'refunded'],
    default: 'pending',
  })
  status: string;

  @Prop({ type: Object })
  paymentDetails: {
    cardLast4?: string;
    cardType?: string;
    transactionId?: string;
    [key: string]: any;
  };

  @Prop({ type: Number, min: 0, default: 0 })
  cashReceived: number;

  @Prop({ type: Number, min: 0, default: 0 })
  change: number;

  @Prop({ type: String })
  notes: string;

  @Prop({ type: Date })
  completedAt: Date;
}

export const TransactionSchema = SchemaFactory.createForClass(Transaction);

// Indexes
TransactionSchema.index({ transactionNumber: 1 }, { unique: true });
TransactionSchema.index({ orderId: 1 });
TransactionSchema.index({ branchId: 1, createdAt: -1 });
TransactionSchema.index({ cashierId: 1 });
TransactionSchema.index({ status: 1 });
TransactionSchema.index({ createdAt: -1 });
