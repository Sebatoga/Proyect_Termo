# EcoGrid local console: build the static site, then serve it with nginx.
# The board connects through Web Serial in the host's Chrome/Edge, so the
# container only serves files and needs no USB access.

FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY index.html vite.config.ts tsconfig.json ./
COPY src ./src
RUN npm run build

FROM nginx:1.27-alpine
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
