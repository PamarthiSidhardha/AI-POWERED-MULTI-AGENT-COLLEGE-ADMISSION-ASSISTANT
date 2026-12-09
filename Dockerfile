# ResearchPilot AI — Production Full-Stack Container (Node 22 + Vite + Express + SQLite3)
FROM node:22-bookworm-slim

# Native build toolchain for better-sqlite3
RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 \
    make \
    g++ \
    ca-certificates \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Install dependencies cleanly using lockfile
COPY package.json package-lock.json ./
RUN npm ci

# Copy complete full-stack source (frontend, backend, shared modules, assets)
COPY index.html tsconfig.json vite.config.ts server.ts metadata.json .env.example ./
COPY shared ./shared
COPY src ./src
COPY server ./server
COPY public ./public

# Build production React + Tailwind frontend bundle into /app/dist
RUN npm run build

# Ensure default persistent data directory exists
RUN mkdir -p /app/data/uploads

ENV NODE_ENV=production
ENV PORT=3000

EXPOSE 3000

CMD ["npm", "start"]
