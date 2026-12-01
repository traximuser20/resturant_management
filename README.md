# Restaurant Management System

Monorepo: NestJS backend + React frontend + PostgreSQL.

## Setup

```bash
cp .env.example .env
# edit .env
npm install
# db
cd apps/api && npx prisma migrate dev && npx prisma db seed
# run
cd ../.. && npm run dev
```

API docs: http://localhost:3000/api/docs
Web: http://localhost:5173

## Demo credentials
- restaurantId: (from seed, check DB)
- email: admin@demo.com
- password: admin123

## Docker
```bash
docker compose up -d
```
EOF