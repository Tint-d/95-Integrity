import {
  IsString,
  IsNotEmpty,
  IsEmail,
  IsOptional,
  IsEnum,
  IsArray,
  IsBoolean,
  IsObject,
  MinLength,
  ValidateIf,
} from 'class-validator';
import { AuthProvider } from '../schemas/user.schema';

export class CreateUserDto {
  @IsString()
  @IsNotEmpty()
  firstName: string;

  @IsString()
  @IsNotEmpty()
  lastName: string;

  @IsEmail()
  @IsOptional()
  @ValidateIf((o) => o.authProvider === AuthProvider.LOCAL || !o.authProvider)
  email?: string;

  @IsString()
  @IsOptional()
  @ValidateIf((o) => o.authProvider === AuthProvider.LOCAL || !o.authProvider)
  username?: string;

  @IsString()
  @IsOptional()
  phone?: string;

  @IsString()
  @IsOptional()
  @MinLength(6)
  @ValidateIf((o) => o.authProvider === AuthProvider.LOCAL || !o.authProvider)
  password?: string;

  @IsEnum(['admin', 'manager', 'cashier', 'staff'])
  @IsOptional()
  role?: string;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  branchIds?: string[];

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  // OAuth fields
  @IsEnum(AuthProvider)
  @IsOptional()
  authProvider?: AuthProvider;

  @IsString()
  @IsOptional()
  @ValidateIf((o) => o.authProvider !== AuthProvider.LOCAL && o.authProvider !== undefined)
  providerId?: string;

  @IsObject()
  @IsOptional()
  @ValidateIf((o) => o.authProvider !== AuthProvider.LOCAL && o.authProvider !== undefined)
  providerData?: {
    picture?: string;
    locale?: string;
    verified?: boolean;
    [key: string]: any;
  };
}

export class UpdateUserDto {
  @IsString()
  @IsOptional()
  firstName?: string;

  @IsString()
  @IsOptional()
  lastName?: string;

  @IsEmail()
  @IsOptional()
  email?: string;

  @IsString()
  @IsOptional()
  username?: string;

  @IsString()
  @IsOptional()
  phone?: string;

  @IsString()
  @IsOptional()
  @MinLength(6)
  password?: string;

  @IsEnum(['admin', 'manager', 'cashier', 'staff'])
  @IsOptional()
  role?: string;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  branchIds?: string[];

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @IsEnum(AuthProvider)
  @IsOptional()
  authProvider?: AuthProvider;

  @IsObject()
  @IsOptional()
  providerData?: {
    picture?: string;
    locale?: string;
    verified?: boolean;
    [key: string]: any;
  };
}
