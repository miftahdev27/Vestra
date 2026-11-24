# VESTRA — production image (Next.js standalone-free, simple & robust)
FROM node:20-bookworm-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:20-bookworm-slim AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

FROM node:20-bookworm-slim AS run
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 UPLOAD_DIR=/data/uploads
COPY --from=build /app ./
RUN mkdir -p /data/uploads
VOLUME ["/data/uploads"]
EXPOSE 3000
# Sync schema, then start. Demo data seeds itself automatically on first request when the DB is empty.
CMD ["sh", "-c", "npx drizzle-kit push --force --config=drizzle.docker.config.ts && npm run start"]
