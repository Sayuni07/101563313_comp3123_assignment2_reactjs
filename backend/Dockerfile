FROM node:22-alpine
ENV NODE_ENV=production
WORKDIR /app

# Install only production dependencies (layer cached until package files change)
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY server.js ./
COPY src ./src

# Folders for logs and uploaded pictures (mounted as volumes by docker-compose)
RUN mkdir -p logs uploads && chown -R node:node /app
USER node

EXPOSE 5000
HEALTHCHECK --interval=15s --timeout=5s --start-period=20s --retries=5 \
  CMD wget -qO- "http://127.0.0.1:${PORT:-5000}/health" > /dev/null || exit 1

CMD ["node", "server.js"]
