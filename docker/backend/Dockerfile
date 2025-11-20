# Use Node.js LTS version as the base image
FROM node:20-slim

# Install MySQL client
RUN apt-get update && apt-get install -y default-mysql-client && rm -rf /var/lib/apt/lists/*

# Create app directory
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm install

# Copy source code
COPY . .

# Create necessary directories
RUN mkdir -p data logs

# Build TypeScript code
RUN npm run build

# Create wait-for-db script
RUN echo '#!/bin/sh\n\
until mysqladmin ping -h"$DB_HOST" -P"$DB_PORT" -u"$DB_USERNAME" -p"$DB_PASSWORD" --silent; do\n\
  echo "Waiting for database connection..."\n\
  sleep 2\n\
done\n\
echo "Database is ready!"\n\
exec "$@"' > /app/wait-for-db.sh && chmod +x /app/wait-for-db.sh

# Create startup script
RUN echo '#!/bin/sh\n\
echo "Waiting for database..."\n\
/app/wait-for-db.sh\n\
echo "Creating root user..."\n\
npm run create-root\n\
echo "Starting application..."\n\
exec "$@"' > /app/start.sh && chmod +x /app/start.sh

# Expose the port the app runs on
EXPOSE 5001

# Command to run the application
CMD ["/app/start.sh", "npm", "start"]
