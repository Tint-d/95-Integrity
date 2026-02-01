import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { IsMongoId } from 'class-validator';
import { Document, Types } from 'mongoose';

export type UserDocument = User & Document;

export enum AuthProvider {
  LOCAL = 'local',
  GOOGLE = 'google',
  FACEBOOK = 'facebook',
  APPLE = 'apple',
  GITHUB = 'github',
}

@Schema({ timestamps: true })
export class User {
  @Prop({ required: true })
  firstName: string;

  @IsMongoId({ message: '_id must be a valid MongoDB ObjectId' })
  _id!: Types.ObjectId;

  @Prop({ required: true })
  lastName: string;

  @Prop({ unique: true, sparse: true })
  email?: string; 

  @Prop({ unique: true, sparse: true })
  username?: string; 

  @Prop()
  phone?: string;

  @Prop()
  password?: string; 

  @Prop({
    type: String,
    enum: ['admin', 'manager', 'cashier', 'staff'],
    default: 'staff',
  })
  role: string;

  @Prop({ type: [String], default: [] })
  branchIds: string[];

  @Prop({ default: true })
  isActive: boolean;

  @Prop({ type: Date })
  lastLogin?: Date;

  @Prop({
    type: String,
    enum: Object.values(AuthProvider),
    default: AuthProvider.LOCAL,
  })
  authProvider: AuthProvider;

  @Prop({ sparse: true })
  providerId?: string; 

  @Prop({ type: Object })
  providerData?: {
    picture?: string;
    locale?: string;
    verified?: boolean;
    [key: string]: any;
  };

  @Prop({ type: Date })
  emailVerifiedAt?: Date;

  @Prop({ type: Date })
  passwordChangedAt?: Date;
}

export const UserSchema = SchemaFactory.createForClass(User);

// Compound indexes for authentication lookups
UserSchema.index({ email: 1 }, { unique: true, sparse: true });
UserSchema.index({ username: 1 }, { unique: true, sparse: true });
UserSchema.index({ providerId: 1, authProvider: 1 }, { unique: true, sparse: true });

// Other indexes
UserSchema.index({ role: 1 });
UserSchema.index({ branchIds: 1 });
UserSchema.index({ isActive: 1 });
UserSchema.index({ authProvider: 1 });