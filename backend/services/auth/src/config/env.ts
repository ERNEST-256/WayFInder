import "dotenv/config";

const PORT = Number(process.env.PORT) || 8000;

const orgins = process.env.ORIGINS?.split(",").map(origins => origins.trim()).filter(Boolean);

const databaseURL = process.env.DATABASE_URL;

if(!databaseURL){
  throw new Error("DATABASE_URL is not defined in the environment variables. Please define DATABASE_URL as a valid PostgreSQL connection string.");
}

if(!orgins?.length){
  throw new Error("ORIGINS is not defined in the environment variables. Please define ORIGINS as a comma-separated list of allowed origins.");  
}

if (!process.env.PORT) {
  console.warn("PORT is not defined in the environment variables. Using default port 8000.");
}

export const env = {
    PORT : PORT,
    ORIGINS: orgins,
    DATABASE_URL: databaseURL,
    NODE_ENV: process.env.NODE_ENV || "",
}as const


