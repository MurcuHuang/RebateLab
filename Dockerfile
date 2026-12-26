FROM node:24-bookworm-slim AS build
WORKDIR /work
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build:local && npm prune --omit=dev

FROM node:24-bookworm-slim
WORKDIR /app
COPY --from=build /work/node_modules ./node_modules
COPY --from=build /work/dist-local ./dist-local
COPY package.json ./
COPY data ./data
COPY src/domain ./src/domain
COPY server ./server
RUN mkdir .local && chown node:node .local
USER node
ENV CONTAINER=yes
EXPOSE 8787
HEALTHCHECK --interval=15s --timeout=4s CMD ["node","-e","fetch('http://127.0.0.1:8787/api/health').then(r=>r.json()).then(r=>process.exit(r.ok?0:1))"]
CMD ["node","server/main.ts"]
