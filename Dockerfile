# syntax=docker/dockerfile:1
# One image for the whole site: the homepage and every game, served by one Node process.
#   docker build -t boga .
FROM node:20-alpine

WORKDIR /app

COPY . .
RUN npm ci

# Builds the homepage and each game for its own /<id>/ prefix.
RUN node scripts/deploy-build.mjs --force

ENV NODE_ENV=production \
    PORT=3000 \
    BOGA_DATA=/data

VOLUME ["/data"]
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --retries=3 \
  CMD wget -qO- http://localhost:3000/api/health || exit 1

CMD ["npm", "start", "-w", "@boga/home"]
