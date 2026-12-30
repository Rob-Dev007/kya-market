import { execFileSync } from "node:child_process";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import type { TestProject } from "vitest/node";
import { assertTestDatabase, TEST_DATABASE } from "./guard";

const MONGODB_VERSION = "8.0.20";

declare module "vitest" {
  interface ProvidedContext {
    databaseUrl: string;
  }
}

/**
 * MongoDB efímero para los tests de integración. Prisma exige replica set
 * para las transacciones, así que se levanta uno de un solo nodo y se crean
 * los índices del schema (los @unique son parte de lo que se prueba).
 */
export default async function setup(project: TestProject) {
  const replSet = await MongoMemoryReplSet.create({
    // LTS fijada: con la 8.3 (rapid release, la que trae por defecto la
    // librería) las escrituras con write concern "majority" no se confirmaban
    // en Linux y prisma db push se quedaba colgado en CI.
    binary: { version: MONGODB_VERSION },
    replSet: { count: 1, storageEngine: "wiredTiger" },
  });
  const databaseUrl = assertTestDatabase(replSet.getUri(TEST_DATABASE));

  try {
    execFileSync("npx", ["prisma", "db", "push", "--skip-generate"], {
      env: { ...process.env, DATABASE_URL: databaseUrl },
      stdio: "inherit",
      // Si el motor de Prisma no conecta, falla en minutos en vez de agotar el timeout del job.
      timeout: 120_000,
    });
  } catch (error) {
    await replSet.stop();
    throw error;
  }

  project.provide("databaseUrl", databaseUrl);
  return () => replSet.stop();
}
