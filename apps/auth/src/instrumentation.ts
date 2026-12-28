/** Next also compiles this file for its edge runtime, which must not load the database. */
export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { registerClients } = await import("./server/authority");
    await registerClients();
  }
}
