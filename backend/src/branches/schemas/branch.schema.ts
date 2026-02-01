import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type BranchDocument = Branch & Document;

@Schema({ timestamps: true })
export class Branch {
  @Prop({ required: true, unique: true })
  name: string;

  @Prop({ required: true })
  code: string;

  @Prop()
  address: string;

  @Prop()
  city: string;

  @Prop()
  state: string;

  @Prop()
  zipCode: string;

  @Prop()
  country: string;

  @Prop()
  phone: string;

  @Prop()
  email: string;

  @Prop({ default: true })
  isActive: boolean;

  @Prop({ type: Object })
  settings: {
    timezone: string;
    currency: string;
    taxRate: number;
    [key: string]: any;
  };

  @Prop({ type: [{ type: String }] })
  managerIds: string[];
}

export const BranchSchema = SchemaFactory.createForClass(Branch);

// Indexes
BranchSchema.index({ code: 1 }, { unique: true });
BranchSchema.index({ name: 1 });
BranchSchema.index({ isActive: 1 });
