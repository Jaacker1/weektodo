FROM node:20-alpine
WORKDIR /app
ENV NODE_OPTIONS=--openssl-legacy-provider
COPY package.json /app
COPY yarn.lock /app
RUN yarn install --frozen-lockfile --ignore-engines && yarn cache clean
COPY . /app
CMD yarn run serve
EXPOSE 8080
