FROM node:24-alpine
WORKDIR /app
ENV NODE_OPTIONS=--openssl-legacy-provider
COPY package.json yarn.lock /app/
RUN yarn --version && yarn install --frozen-lockfile --ignore-scripts --ignore-engines && yarn cache clean
COPY . /app
CMD ["yarn", "dev"]
EXPOSE 8080
