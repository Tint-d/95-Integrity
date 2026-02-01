# Environment Variables Setup

## Quick Setup

1. Copy the example file:
```bash
cp .env.example .env
```

2. Update the values in `.env` file with your actual configuration.

## Environment Variables

### Application Settings
```env
NODE_ENV=development
PORT=3000
API_PREFIX=api
```

### MongoDB Configuration
```env
MONGODB_URI=mongodb://localhost:27017/pos-system
MONGODB_TEST_URI=mongodb://localhost:27017/pos-system-test
```

### Redis Configuration
```env
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=
REDIS_DB=0
REDIS_TTL=3600
```

### JWT Configuration (for authentication)
```env
JWT_SECRET=your-secret-key-change-this-in-production
JWT_EXPIRES_IN=7d
```

### WebSocket Configuration
```env
WS_PORT=3001
WS_CORS_ORIGIN=http://localhost:3000
```

### Rate Limiting
```env
THROTTLE_TTL=60
THROTTLE_LIMIT=100
```

## Redis Issue - Port Already in Use

If you see the error: `bind: Address already in use` on port 6379, it means Redis is already running.

### Solution 1: Use the existing Redis instance (Recommended)
Your Redis is already running (PID: 26101). Just use it - no need to start a new one!

### Solution 2: Stop the existing Redis and start fresh
```bash
# Find the Redis process
ps aux | grep redis

# Stop it (replace PID with actual process ID)
kill <PID>

# Or if installed via Homebrew
brew services stop redis

# Then start it again
redis-server
# Or with Homebrew
brew services start redis
```

### Solution 3: Run Redis on a different port
```bash
# Start Redis on a different port
redis-server --port 6380

# Then update your .env file:
REDIS_PORT=6380
```

### Solution 4: Run Redis in background (if not already running)
```bash
# Using nohup
nohup redis-server > redis.log 2>&1 &

# Or using Homebrew services (macOS)
brew services start redis

# Or using systemd (Linux)
sudo systemctl start redis
sudo systemctl enable redis  # to start on boot
```

## Verify Redis is Running

```bash
# Test connection
redis-cli ping
# Should return: PONG

# Check if port is in use
lsof -i :6379

# Check Redis info
redis-cli info
```

## MongoDB Setup

Make sure MongoDB is running:

```bash
# Check if MongoDB is running
lsof -i :27017

# Start MongoDB (if using Homebrew on macOS)
brew services start mongodb-community

# Or start manually
mongod --dbpath /path/to/data/directory
```
