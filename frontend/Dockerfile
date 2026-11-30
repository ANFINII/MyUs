FROM node:26-alpine
RUN npm install -g corepack && corepack enable
WORKDIR /frontend
COPY . .
RUN pnpm install --frozen-lockfile
RUN pnpm run build
