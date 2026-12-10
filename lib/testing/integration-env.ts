/** Variables de entorno mínimas para importar módulos de servidor en tests. */
export const TEST_ENV = {
  NODE_ENV: "test",
  DATABASE_URL: "postgres://test:test@localhost:5432/test",
  BETTER_AUTH_SECRET: "test-secret-test-secret-test-secret-0000",
  NEXT_PUBLIC_APP_URL: "http://localhost:3000",
} as const;
