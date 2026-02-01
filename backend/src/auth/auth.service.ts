import {
  Injectable,
  UnauthorizedException,
  ConflictException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UsersService } from '../users/users.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import * as bcrypt from 'bcrypt';
import { AuthProvider } from '../users/schemas/user.schema';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
  ) {}

  async validateUser(email: string, password: string): Promise<any> {
    const user = await this.usersService.findByEmail(email);
    if (!user) {
      return null;
    }

    // Check if user has a password (local auth)
    if (!user.password) {
      throw new UnauthorizedException(
        'This account was created with a social login. Please use the original sign-in method.',
      );
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return null;
    }

    // Check if user is active
    if (!user.isActive) {
      throw new UnauthorizedException('Account is inactive');
    }

    // Update last login
    await this.usersService.update(user._id.toString(), {
      lastLogin: new Date(),
    } as any);

    const { password: _, ...result } = user;
    return result;
  }

  async login(loginDto: LoginDto) {
    const user = await this.validateUser(loginDto.email, loginDto.password);
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const payload = {
      email: user.email,
      sub: user._id.toString(),
      role: user.role,
    };

    return {
      access_token: this.jwtService.sign(payload),
      user: {
        id: user._id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
      },
    };
  }

  async register(registerDto: RegisterDto) {
    // Check if user already exists
    const existingUser = await this.usersService.findByEmail(registerDto.email);
    if (existingUser) {
      throw new ConflictException('Email already exists');
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(registerDto.password, 10);

    // Create user
    const user = await this.usersService.create({
      ...registerDto,
      password: hashedPassword,
      authProvider: AuthProvider.LOCAL,
    });

    const payload = {
      email: user.email,
      sub: user._id.toString(),
      role: user.role,
    };

    return {
      access_token: this.jwtService.sign(payload),
      user: {
        id: user._id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
      },
    };
  }

  async googleLogin(user: any) {
    if (!user) {
      throw new UnauthorizedException('No user from Google');
    }

    // Check if user exists by email
    let existingUser = await this.usersService.findByEmail(user.email);

    if (existingUser) {
      // If user exists but with different provider, throw error
      if (existingUser.authProvider !== AuthProvider.GOOGLE) {
        throw new ConflictException(
          `An account with this email already exists. Please use ${existingUser.authProvider} login.`,
        );
      }
    } else {
      // Create new user
      existingUser = await this.usersService.create({
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        authProvider: AuthProvider.GOOGLE,
        providerId: user.providerId,
        providerData: {
          picture: user.picture,
        },
        emailVerifiedAt: new Date(),
        lastLogin: new Date(),
      } as any);
    }

    // Update last login
    await this.usersService.update(existingUser._id.toString(), {
      lastLogin: new Date(),
    } as any);

    const payload = {
      email: existingUser.email,
      sub: existingUser._id.toString(),
      role: existingUser.role,
    };

    return {
      access_token: this.jwtService.sign(payload),
      user: {
        id: existingUser._id,
        email: existingUser.email,
        firstName: existingUser.firstName,
        lastName: existingUser.lastName,
        role: existingUser.role,
      },
    };
  }
}
