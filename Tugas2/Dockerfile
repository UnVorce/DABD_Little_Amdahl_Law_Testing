FROM node:18-alpine

WORKDIR /app

# package.json dulu
COPY package*.json ./

# install dependencies
RUN npm install

# copy semua
COPY . .

# generate dummy files
RUN node generate-files.js

EXPOSE 3001

CMD ["npm", "start"]
