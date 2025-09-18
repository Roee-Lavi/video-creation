FROM node:18-alpine

WORKDIR /app

RUN mkdir -p /app/uploads /app/static /app/logs && \
    chmod 755 /app/uploads /app/static /app/logs

COPY package.json ./

RUN npm install --production

COPY . .

RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001 && \
    chown -R nodejs:nodejs /app

USER nodejs

EXPOSE 5000

CMD ["node", "server.js"]