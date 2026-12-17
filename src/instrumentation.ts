export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { warmUp } = await import('./lib/dvach/warmup');
    void warmUp().catch(() => undefined);
  }
}
