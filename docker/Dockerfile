# 開発用のコンテナ。手元のPCには Node.js を入れずに、この中だけで動かす
FROM node:22-slim
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
EXPOSE 5173
CMD ["npm", "run", "dev"]
