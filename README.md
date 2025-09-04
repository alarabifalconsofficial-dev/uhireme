UHireME Monorepo

Overview

This repository contains the core services and apps for UHireME as specified in the PRD. It includes:
- apps/api: Node.js (TypeScript) Express API with Prisma/PostgreSQL and Redis
- apps/mobile: Expo React Native app (TypeScript)
- infra: Docker Compose for PostgreSQL, Redis, and Adminer

Quick Start

Prerequisites
- Node.js 18+
- Docker and Docker Compose

1) Start infrastructure (PostgreSQL, Redis)

```bash
cd infra
docker compose up -d
```

2) API setup

```bash
cd ../apps/api
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run dev
```

The API runs at http://localhost:4000 by default.

3) Mobile app (Expo)

```bash
cd ../../apps/mobile
npm install
npm run start
```

Environments

- Development: Local with Docker Compose
- Staging/Production: To be provisioned on cloud (AWS/GCP/Azure) per PRD

Services

- PostgreSQL: port 5432
- Redis: port 6379
- Adminer (DB UI): http://localhost:8080

Credentials

- Adminer: System: PostgreSQL, Server: host.docker.internal (or db), User: postgres, Password: postgres, Database: uhireme

License

Proprietary – UHireME 2025

