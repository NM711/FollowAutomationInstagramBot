FROM mcr.microsoft.com/playwright:v1.55.1-noble
WORKDIR /usr/src/app
COPY . .
RUN npm install
# Then build the app, then run the built app
RUN npm run build
CMD ["npm", "run", "start"]
