# To use this Dockerfile, you have to set `output: 'standalone'` in your next.config.mjs file.
# From https://github.com/vercel/next.js/blob/canary/examples/with-docker/Dockerfile

FROM node:24 AS base

WORKDIR /app

COPY . .
RUN npm install

RUN npm run build

ENV NODE_ENV production

USER root

EXPOSE 3000

ENV PORT 3000
ENV HOSTNAME="0.0.0.0"

# server.js is created by next build from the standalone output
# https://nextjs.org/docs/pages/api-reference/next-config-js/output
CMD npm run migrate && npm run start
