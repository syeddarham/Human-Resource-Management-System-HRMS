import mysql from "mysql2/promise";

type DatabaseConfig = {
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
};

const pool = mysql.createPool(getDatabaseConfig());

function getDatabaseConfig(): DatabaseConfig {
  return {
    host: process.env.MYSQL_HOST ?? process.env.DB_HOST ?? "localhost",
    port: Number(process.env.MYSQL_PORT ?? process.env.DB_PORT ?? 3306),
    user:
      process.env.MYSQL_USERNAME ?? process.env.DB_USER ?? process.env.DB_USERNAME ?? "root",
    password:
      process.env.MYSQL_PASSWORD ?? process.env.DB_PASSWORD ?? process.env.DB_PASS ?? "",
    database:
      process.env.MYSQL_DATABASE ?? process.env.DB_NAME ?? process.env.DB_DATABASE ?? "hrms",
  };
}

export default pool;