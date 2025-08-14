# # # ---- Base Stage ----
# # # Use a specific LTS version of Node.js on Alpine for a small and stable base.
# # # 'as base' names this stage for later reference.
# # FROM node:22-alpine AS base
# # WORKDIR /usr/src/app

# # # ---- Dependencies Stage ----
# # # This stage is only for installing npm dependencies.
# # FROM base AS deps
# # # Copy package files
# # COPY package.json package-lock.json ./
# # # Use 'npm ci' for clean, reproducible builds from package-lock.json
# # RUN npm ci

# # # ---- Build Stage ----
# # # If you have a build step (e.g., for TypeScript, Webpack), add it here.
# # # If not, you can skip this stage.
# # FROM deps AS build
# # COPY . .
# # # Example build command, adjust if needed
# # RUN npm run build


# # # ---- Production Stage ----
# # # This is the final, minimal image.
# # FROM base AS production
# # # Copy environment variables from the base stage
# # ENV NODE_ENV=production
# # # The official Node.js images create a non-root user 'node' for security.
# # USER node
# # # Copy only the necessary production dependencies from the 'deps' stage.
# # COPY --chown=node:node --from=deps /usr/src/app/node_modules ./node_modules
# # # Copy the built application code (if you have a build stage)
# # COPY --chown=node:node --from=build /usr/src/app/dist ./dist
# # # Or copy source code if you don't have a build step
# # # COPY --chown=node:node /usr/src/app/src ./src

# # # Expose the port your app runs on
# # EXPOSE 4000

# # # The command to run your application
# # CMD [ "node", "dist/index.js" ] # Adjust the entry point file as needed


# # # # ---- Base Stage ----
# # # FROM node:22-alpine AS base
# # # # Install pnpm globally
# # # RUN npm i -g pnpm
# # # WORKDIR /usr/src/app

# # # # ---- Dependencies Stage ----
# # # FROM base AS deps
# # # COPY package.json pnpm-lock.yaml ./
# # # # Use pnpm to install only production dependencies
# # # RUN pnpm install --prod

# # # # ---- Build Stage ----
# # # FROM base AS builder
# # # COPY . .
# # # RUN pnpm install --force
# # # RUN pnpm run build

# # # # ---- Production Stage ----
# # # FROM base AS production
# # # ENV NODE_ENV=production
# # # USER node
# # # # Copy the lean pnpm node_modules from the 'deps' stage
# # # COPY --from=deps /usr/src/app/node_modules ./node_modules
# # # # Copy the built application code
# # # COPY --from=builder /usr/src/app/dist ./dist

# # # EXPOSE 3000
# # # CMD [ "node", "dist/index.js" ]

# # ---- Base Stage ----
# # Use a smaller Node.js image with only essential components
# # FROM node:22-alpine AS base
# # WORKDIR /usr/src/app

# # # ---- Dependencies Stage ----
# # FROM base AS deps
# # # Copy only package files needed for installation
# # COPY package.json package-lock.json ./

# # # Install only production dependencies to reduce size
# # RUN npm ci --only=production --no-audit --no-fund && \
# #     # Create a separate layer for dev dependencies (needed for build only)
# #     cp -R node_modules prod_node_modules && \
# #     npm ci --no-audit --no-fund

# # # ---- Build Stage ----
# # FROM deps AS build
# # # Copy source files
# # COPY . .
# # # Use the standard build process
# # RUN npm run build

# # # ---- Production Stage ----
# # # Use a smaller Node.js image for production
# # FROM node:22-alpine AS production
# # WORKDIR /usr/src/app

# # # Set production environment
# # ENV NODE_ENV=production

# # # Use non-root user for security
# # USER node

# # # Copy only the compiled JavaScript files from dist
# # COPY --chown=node:node --from=build /usr/src/app/dist ./dist

# # # Copy only production dependencies
# # COPY --chown=node:node --from=deps /usr/src/app/prod_node_modules ./node_modules

# # # Copy any static assets if needed
# # COPY --chown=node:node --from=build /usr/src/app/dist/static ./dist/static

# # # Expose the port your app runs on
# # EXPOSE 4000

# # # Run the application
# # CMD [ "node", "dist/index.js" ]


# # ---- Base Stage ----
# # Use the smallest possible Node.js image
# FROM node:22-alpine AS base

# # ---- Dependencies Stage ----
# FROM base AS deps
# WORKDIR /usr/src/app

# # Copy only package files needed for installation
# COPY package.json package-lock.json ./

# # Install only production dependencies with aggressive size optimization
# RUN npm ci --only=production --no-audit --no-fund --prefer-offline --no-optional && \
#     # Remove npm cache and unnecessary files
#     npm cache clean --force && \
#     rm -rf /root/.npm /root/.node-gyp /tmp/*

# # ---- Build Stage ----
# FROM base AS build
# WORKDIR /usr/src/app

# # Copy only what's needed for the build
# COPY package.json package-lock.json tsconfig.json ./
# COPY src/ ./src/

# # Install dev dependencies for build only
# RUN npm ci --no-audit --no-fund

# # Build the application
# RUN npm run build

# # ---- Production Stage ----
# # Use the smallest Node.js image for production (instead of Alpine directly)
# FROM node:22-alpine AS production

# # Set production environment
# ENV NODE_ENV=production

# # Create a non-root user (Alpine-compatible way)
# RUN addgroup -S appgroup && adduser -S appuser -G appgroup

# WORKDIR /usr/src/app

# # Switch to non-root user
# USER appuser

# # Copy only the compiled JavaScript files from dist
# COPY --chown=appuser:appgroup --from=build /usr/src/app/dist ./dist

# # Copy only the minimal required production dependencies
# COPY --chown=appuser:appgroup --from=deps /usr/src/app/node_modules ./node_modules

# # Remove unnecessary files from node_modules
# RUN find ./node_modules -type f -name "*.d.ts" -delete && \
#     find ./node_modules -type f -name "*.md" -delete && \
#     find ./node_modules -type d -name "test" -exec rm -rf {} +; true && \
#     find ./node_modules -type d -name "tests" -exec rm -rf {} +; true && \
#     find ./node_modules -type d -name "docs" -exec rm -rf {} +; true && \
#     find ./node_modules -type d -name "examples" -exec rm -rf {} +; true

# # Expose the port your app runs on
# EXPOSE 4000

# # Run the application
# CMD [ "node", "dist/index.js" ]



FROM node:20 AS build-env
COPY . /app
WORKDIR /app

RUN npm install

RUN npm run build
RUN wget https://gobinaries.com/tj/node-prune --output-document - | /bin/sh && node-prune
RUN rm -rf node_modules
RUN npm install --only=production


FROM gcr.io/distroless/nodejs20-debian12
COPY --from=build-env /app/dist /app
COPY --from=build-env /app/node_modules /app/node_modules
COPY --from=build-env /app/.env /app/.env

WORKDIR /app
CMD ["index.js"]