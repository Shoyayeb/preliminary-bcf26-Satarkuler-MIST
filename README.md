# FrostByte Logistics Server

Cold-chain logistics validation server - "Refusal as a Service"

## Quick Start

### Using Docker (Recommended)

```bash
# Build and start all services
docker compose up --build -d

# View logs
docker compose logs -f

# Stop services
docker compose down
```

### Local Development

```bash
cd server
pnpm install
pnpm dev
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /locations | Create a location |
| GET | /locations | List all locations |
| POST | /products | Create a product |
| GET | /products | List all products |
| POST | /storage-units | Create a storage unit |
| GET | /storage-units | List all storage units |
| POST | /routes | Create a transport route |
| GET | /routes | List all routes |
| POST | /demands | Create a delivery demand |
| GET | /demands | List all demands |
| GET | /network/summary | Get network snapshot |
| POST | /temps/validate | Validate temperature compatibility |
| POST | /network/validate | Validate network feasibility |

## Testing

```bash
cd server
pnpm test
```

## Project Structure

```
├── database/
│   └── init.sql           # Database initialization
├── docs/
│   ├── architecture/
│   │   └── microservices.md
│   └── database/
│       ├── schemas.md
│       └── schemas.sql
├── server/
│   ├── src/
│   │   ├── config/        # Database configuration
│   │   ├── models/        # Data models
│   │   ├── routes/        # API routes
│   │   ├── services/      # Business logic
│   │   ├── app.js         # Express app
│   │   └── index.js       # Entry point
│   ├── tests/             # Unit tests
│   └── Dockerfile
└── docker-compose.yaml
```
