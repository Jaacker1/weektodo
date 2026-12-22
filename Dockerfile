FROM node:24-alpine
WORKDIR /app
COPY package.json yarn.lock /app
RUN npm install --global yarn && yarn install --frozen-lockfile --ignore-scripts && yarn cache clean
COPY . /app
CMD ["yarn", "serve"]
EXPOSE 8080
