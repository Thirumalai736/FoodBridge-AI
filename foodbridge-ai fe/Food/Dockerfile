# Build stage
FROM node:20-alpine AS build
WORKDIR /app
ARG VITE_AUTH_API_BASE_URL=http://localhost:8081
ARG VITE_CORE_API_BASE_URL=http://localhost:8082
ENV VITE_AUTH_API_BASE_URL=$VITE_AUTH_API_BASE_URL
ENV VITE_CORE_API_BASE_URL=$VITE_CORE_API_BASE_URL
COPY package*.json ./
RUN npm ci --ignore-scripts
COPY . .
RUN npm run build

# Production stage with Nginx
FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 3000
CMD ["nginx", "-g", "daemon off;"]
