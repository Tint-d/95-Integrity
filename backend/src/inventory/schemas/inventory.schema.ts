import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema } from 'mongoose';

export type InventoryDocument = Inventory & Document;

@Schema({ timestamps: true })
export class Inventory {
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Product', required: true })
  productId: string;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Branch', required: true })
  branchId: string;

  @Prop({ type: Number, required: true, min: 0, default: 0 })
  quantity: number;

  @Prop({ type: Number, min: 0, default: 0 })
  reservedQuantity: number; // Reserved for pending orders

  @Prop({ type: Number, min: 0 })
  reorderPoint: number; // Minimum stock level before reordering

  @Prop({ type: Number, min: 0 })
  maxStock: number; // Maximum stock level

  @Prop({ type: String, enum: ['in', 'out', 'adjustment', 'transfer'], required: true })
  lastMovementType: string;

  @Prop({ type: Date })
  lastMovementDate: Date;

  @Prop({ type: String })
  lastMovementNote: string;
}

export const InventorySchema = SchemaFactory.createForClass(Inventory);

// Indexes
InventorySchema.index({ productId: 1, branchId: 1 }, { unique: true });
InventorySchema.index({ branchId: 1 });
InventorySchema.index({ quantity: 1 });
InventorySchema.index({ lastMovementDate: 1 });
