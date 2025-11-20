import "reflect-metadata";
import { DataSource } from "typeorm";
import { CONFIG } from "@config";
import { logError, logInfo } from "@services/loggingService";

export const AppDataSource = new DataSource({
  type: CONFIG.DB_TYPE as any,
  host: CONFIG.DB_HOST,
  port: CONFIG.DB_PORT,
  username: CONFIG.DB_USERNAME,
  password: CONFIG.DB_PASSWORD,
  database: CONFIG.DB_NAME,
  entities: CONFIG.DB_ENTITIES,
  synchronize: true,
  logging: false,
  charset: "utf8mb4"
});

export async function initializeDatabase() {
  try {
  await AppDataSource.initialize();
  logInfo("Successfully connected to DB");
  } catch (error) {
    logError("Error connecting to database:", error);
    throw error;
  }
}

export async function closeDatabase() {
  try {
    await AppDataSource.destroy();
    logInfo("Database connection closed.");
  } catch (error) {
    logError("Error while closing database:", error);
  }
}
