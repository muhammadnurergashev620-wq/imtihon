import { config } from 'dotenv';
config({ quiet: true });

export const env = {
  PORT: Number(process.env.PORT),
  DB_URI: String(process.env.DB_URI),
  SUPERADMIN: {
    USERNAME: String(process.env.SUPERADMIN_USERNAME),
    PASSWORD: String(process.env.SUPERADMIN_PASSWORD),
  },
  TOKEN: {
    ACCESS_KEY: String(process.env.ACCESS_TOKEN_KEY),
    ACCESS_TIME: String(process.env.ACCESS_TOKEN_TIME),
  },
};
