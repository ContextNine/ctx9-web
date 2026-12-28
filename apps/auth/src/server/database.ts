import pg from "pg";

/** Opens a pool that survives database maintenance by dropping failed idle clients. */
export function createPool(connectionString: string, max = 5): pg.Pool {
  const pool = new pg.Pool({
    connectionString,
    max,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
  });
  pool.on("error", () => {
    console.error(JSON.stringify({ code: "database-idle-connection-lost" }));
  });
  return pool;
}

export async function transaction<T>(
  pool: pg.Pool,
  work: (client: pg.PoolClient) => Promise<T>,
): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await work(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name}-required`);
  return value;
}
