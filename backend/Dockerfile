# ---- deps ----
FROM node:22-alpine AS deps
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev

# ---- build ----
FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json prisma.config.ts ./
COPY prisma/ prisma/
RUN npm ci
RUN npx prisma generate
COPY . .
RUN npm run build

# ---- runtime ----
FROM node:22-alpine AS runtime
WORKDIR /app
RUN addgroup --system app && adduser --system --ingroup app app
COPY --from=deps  /app/node_modules node_modules
COPY --from=build /app/dist dist
USER app
EXPOSE 3000
CMD ["node", "dist/server.js"]
