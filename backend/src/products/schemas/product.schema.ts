import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type ProductDocument = Product & Document;

@Schema({ timestamps: true })
export class Product {
  @Prop({ required: true })
  name: string;

  @Prop({ required: true, unique: true })
  sku: string;

  @Prop()
  barcode: string;

  @Prop({ required: true })
  description: string;

  @Prop({ required: true, type: Number, min: 0 })
  price: number;

  @Prop({ type: Number, min: 0, default: 0 })
  cost: number;

  @Prop({ required: true, type: String })
  category: string;

  @Prop({ type: [String], default: [] })
  tags: string[];

  @Prop({ type: String })
  imageUrl: string;

  @Prop({ default: true })
  isActive: boolean;

  @Prop({ default: true })
  trackInventory: boolean;

  @Prop({ type: Object })
  attributes: {
    brand?: string;
    size?: string;
    color?: string;
    weight?: number;
    [key: string]: any;
  };

  @Prop({ type: String })
  branchId: string; // For branch-specific products
}

export const ProductSchema = SchemaFactory.createForClass(Product);

// Indexes
ProductSchema.index({ sku: 1 }, { unique: true });
ProductSchema.index({ barcode: 1 });
ProductSchema.index({ name: 1 });
ProductSchema.index({ category: 1 });
ProductSchema.index({ branchId: 1 });
ProductSchema.index({ isActive: 1 });
