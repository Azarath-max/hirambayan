import "dotenv/config";

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

const corsOriginRaw = process.env.CORS_ORIGIN ?? "*";
export const env = {
  PORT: Number(process.env.PORT ?? 4000),
  DATABASE_URL: required("DATABASE_URL"),
  JWT_SECRET: required("JWT_SECRET"),
  CORS_ORIGIN: corsOriginRaw === "*" ? "*" : corsOriginRaw.split(",").map((s) => s.trim()).filter(Boolean),
  NODE_ENV: process.env.NODE_ENV ?? "development",
  CLOUDINARY_CLOUD_NAME: (process.env.CLOUDINARY_CLOUD_NAME ?? "").trim(),
  CLOUDINARY_API_KEY: (process.env.CLOUDINARY_API_KEY ?? "").trim(),
  CLOUDINARY_API_SECRET: (process.env.CLOUDINARY_API_SECRET ?? "").trim(),
  CLOUDINARY_FOLDER: (process.env.CLOUDINARY_FOLDER ?? "hirambayan").trim(),
};
