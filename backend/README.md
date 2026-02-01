<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" /></a>
</p>

[circleci-image]: https://img.shields.io/circleci/build/github/nestjs/nest/master?token=abc123def456
[circleci-url]: https://circleci.com/gh/nestjs/nest

  <p align="center">A progressive <a href="http://nodejs.org" target="_blank">Node.js</a> framework for building efficient and scalable server-side applications.</p>
    <p align="center">
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/v/@nestjs/core.svg" alt="NPM Version" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/l/@nestjs/core.svg" alt="Package License" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/dm/@nestjs/common.svg" alt="NPM Downloads" /></a>
<a href="https://circleci.com/gh/nestjs/nest" target="_blank"><img src="https://img.shields.io/circleci/build/github/nestjs/nest/master" alt="CircleCI" /></a>
<a href="https://discord.gg/G7Qnnhy" target="_blank"><img src="https://img.shields.io/badge/discord-online-brightgreen.svg" alt="Discord"/></a>
<a href="https://opencollective.com/nest#backer" target="_blank"><img src="https://opencollective.com/nest/backers/badge.svg" alt="Backers on Open Collective" /></a>
<a href="https://opencollective.com/nest#sponsor" target="_blank"><img src="https://opencollective.com/nest/sponsors/badge.svg" alt="Sponsors on Open Collective" /></a>
  <a href="https://paypal.me/kamilmysliwiec" target="_blank"><img src="https://img.shields.io/badge/Donate-PayPal-ff3f59.svg" alt="Donate us"/></a>
    <a href="https://opencollective.com/nest#sponsor"  target="_blank"><img src="https://img.shields.io/badge/Support%20us-Open%20Collective-41B883.svg" alt="Support us"></a>
  <a href="https://twitter.com/nestframework" target="_blank"><img src="https://img.shields.io/twitter/follow/nestframework.svg?style=social&label=Follow" alt="Follow us on Twitter"></a>
</p>
  <!--[![Backers on Open Collective](https://opencollective.com/nest/backers/badge.svg)](https://opencollective.com/nest#backer)
  [![Sponsors on Open Collective](https://opencollective.com/nest/sponsors/badge.svg)](https://opencollective.com/nest#sponsor)-->

## Description

Multi-Branch POS (Point of Sale) System built with NestJS, MongoDB, Redis, and WebSockets.

This is a production-ready, scalable backend system designed for managing multiple retail branches with real-time synchronization, inventory management, order processing, and transaction handling.

## Architecture Overview

### Technology Stack
- **Runtime**: Bun (high-performance JavaScript runtime)
- **Framework**: NestJS with TypeScript
- **Database**: MongoDB with Mongoose ODM
- **Cache & Pub/Sub**: Redis (ioredis)
- **Real-time**: WebSockets (Socket.io)
- **Validation**: class-validator, class-transformer

### Key Features
- ✅ Multi-branch support with branch-specific data isolation
- ✅ Real-time updates via WebSockets
- ✅ Redis caching for improved performance
- ✅ Redis pub/sub for inter-branch communication
- ✅ Inventory management with reservation system
- ✅ Order processing with status tracking
- ✅ Transaction processing with multiple payment methods
- ✅ User management with role-based access
- ✅ Product catalog management
- ✅ RESTful API with proper validation
- ✅ Global exception handling and response transformation
- ✅ Rate limiting and throttling

### Project Structure

```
backend/
├── src/
│   ├── branches/          # Branch management module
│   ├── products/          # Product catalog module
│   ├── inventory/        # Inventory management module
│   ├── orders/           # Order processing module
│   ├── transactions/     # Transaction processing module
│   ├── users/            # User management module
│   ├── websocket/        # WebSocket gateway for real-time communication
│   ├── redis/            # Redis service for caching and pub/sub
│   ├── database/         # MongoDB connection module
│   ├── config/           # Configuration management
│   ├── common/           # Shared utilities, decorators, filters, interceptors
│   └── main.ts           # Application entry point
```

### Core Modules

#### Branches Module
Manages retail branch information, settings, and configurations.

#### Products Module
Handles product catalog with SKU, pricing, categories, and attributes.

#### Inventory Module
Tracks inventory levels per branch with:
- Quantity tracking
- Reservation system for pending orders
- Reorder points and max stock levels
- Movement history (in, out, adjustment, transfer)

#### Orders Module
Processes sales orders with:
- Order creation with inventory validation
- Automatic inventory reservation
- Status management (pending, processing, completed, cancelled, refunded)
- Order number generation

#### Transactions Module
Handles payment processing:
- Multiple payment methods (cash, card, mobile, mixed)
- Change calculation for cash payments
- Transaction number generation
- Automatic order completion on successful payment

#### Users Module
User management with roles (admin, manager, cashier, staff) and branch access control.

### Real-time Communication

The system uses WebSockets for real-time updates:
- Branch-specific rooms for targeted updates
- Global events for system-wide notifications
- Redis pub/sub for multi-instance synchronization

**WebSocket Events:**
- `join:branch` - Join a branch room
- `leave:branch` - Leave a branch room
- `order:created`, `order:status_updated` - Order events
- `inventory:updated`, `inventory:created` - Inventory events
- `transaction:created` - Transaction events
- `branch:created`, `branch:updated`, `branch:deleted` - Branch events
- `product:created`, `product:updated`, `product:deleted` - Product events

### Caching Strategy

Redis is used for:
- **Caching**: Frequently accessed data (products, branches, inventory)
- **Pub/Sub**: Inter-branch and inter-instance communication
- **TTL**: Configurable cache expiration (default: 5 minutes)

### API Endpoints

All endpoints are prefixed with `/api` by default.

**Branches:**
- `GET /api/branches` - List all branches (paginated)
- `GET /api/branches/:id` - Get branch details
- `POST /api/branches` - Create new branch
- `PATCH /api/branches/:id` - Update branch
- `DELETE /api/branches/:id` - Delete branch

**Products:**
- `GET /api/products` - List products (with optional branchId filter)
- `GET /api/products/:id` - Get product details
- `POST /api/products` - Create new product
- `PATCH /api/products/:id` - Update product
- `DELETE /api/products/:id` - Delete product

**Inventory:**
- `GET /api/inventory/branch/:branchId` - Get all inventory for a branch
- `GET /api/inventory/product/:productId` - Get inventory for a product
- `GET /api/inventory/:productId/:branchId` - Get specific inventory record
- `POST /api/inventory` - Create inventory record
- `POST /api/inventory/movement` - Record inventory movement
- `POST /api/inventory/reserve` - Reserve inventory
- `POST /api/inventory/release` - Release reserved inventory

**Orders:**
- `GET /api/orders` - List orders (with optional branchId filter)
- `GET /api/orders/:id` - Get order details
- `POST /api/orders` - Create new order
- `PATCH /api/orders/:id/status` - Update order status

**Transactions:**
- `GET /api/transactions` - List transactions (with optional branchId filter)
- `GET /api/transactions/:id` - Get transaction details
- `POST /api/transactions` - Process payment

**Users:**
- `GET /api/users` - List users (paginated)
- `GET /api/users/:id` - Get user details
- `POST /api/users` - Create new user
- `PATCH /api/users/:id` - Update user
- `DELETE /api/users/:id` - Delete user

## Project setup

```bash
$ bun install
```

## Compile and run the project

```bash
# development
$ bun run start

# watch mode
$ bun run start:dev

# production mode
$ bun run start:prod
```

## Run tests

```bash
# unit tests
$ bun run test

# e2e tests
$ bun run test:e2e

# test coverage
$ bun run test:cov
```

## Deployment

When you're ready to deploy your NestJS application to production, there are some key steps you can take to ensure it runs as efficiently as possible. Check out the [deployment documentation](https://docs.nestjs.com/deployment) for more information.

If you are looking for a cloud-based platform to deploy your NestJS application, check out [Mau](https://mau.nestjs.com), our official platform for deploying NestJS applications on AWS. Mau makes deployment straightforward and fast, requiring just a few simple steps:

```bash
$ bun install -g @nestjs/mau
$ mau deploy
```

With Mau, you can deploy your application in just a few clicks, allowing you to focus on building features rather than managing infrastructure.

## Resources

Check out a few resources that may come in handy when working with NestJS:

- Visit the [NestJS Documentation](https://docs.nestjs.com) to learn more about the framework.
- For questions and support, please visit our [Discord channel](https://discord.gg/G7Qnnhy).
- To dive deeper and get more hands-on experience, check out our official video [courses](https://courses.nestjs.com/).
- Deploy your application to AWS with the help of [NestJS Mau](https://mau.nestjs.com) in just a few clicks.
- Visualize your application graph and interact with the NestJS application in real-time using [NestJS Devtools](https://devtools.nestjs.com).
- Need help with your project (part-time to full-time)? Check out our official [enterprise support](https://enterprise.nestjs.com).
- To stay in the loop and get updates, follow us on [X](https://x.com/nestframework) and [LinkedIn](https://linkedin.com/company/nestjs).
- Looking for a job, or have a job to offer? Check out our official [Jobs board](https://jobs.nestjs.com).

## Support

Nest is an MIT-licensed open source project. It can grow thanks to the sponsors and support by the amazing backers. If you'd like to join them, please [read more here](https://docs.nestjs.com/support).

## Stay in touch

- Author - [Kamil Myśliwiec](https://twitter.com/kammysliwiec)
- Website - [https://nestjs.com](https://nestjs.com/)
- Twitter - [@nestframework](https://twitter.com/nestframework)

## License

Nest is [MIT licensed](https://github.com/nestjs/nest/blob/master/LICENSE).
