FROM node:18-alpine AS builder
WORKDIR /app
# Copy only package manifests first for efficient caching
COPY package.json package-lock.json ./
COPY packages/core/package.json packages/core/package.json
COPY packages/data/package.json packages/data/package.json
COPY packages/providers/package.json packages/providers/package.json
COPY packages/agents/package.json packages/agents/package.json
COPY packages/workflows/package.json packages/workflows/package.json
COPY packages/reports/package.json packages/reports/package.json
COPY packages/server/package.json packages/server/package.json
COPY packages/worker/package.json packages/worker/package.json
COPY apps/web/package.json apps/web/package.json
# Install production dependencies only
RUN npm ci --ignore-scripts

# Copy the rest of the repository
COPY . .

# Build all TypeScript packages
RUN npm run build --silent

FROM node:18-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production

# Copy node_modules and built files from builder
COPY --from=builder /app/node_modules /app/node_modules
COPY --from=builder /app/packages /app/packages
COPY --from=builder /app/apps/web/dist /app/apps/web/dist
COPY --from=builder /app/scripts /app/scripts

# Expose port
EXPOSE 3000

# Default command runs the API server. Override CMD to run the worker.
CMD ["node", "packages/server/dist/index.js"]