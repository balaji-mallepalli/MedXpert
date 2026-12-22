/** How long a model that failed or stalled is tried last instead of first. */
const BUSY_MS = 2 * 60_000;
const busyUntil = new Map<string, number>();

/** Models in order of preference, with recently overloaded ones moved to the end. */
export function byHealth(models: string[], now = Date.now()) {
  const busy = (m: string) => (busyUntil.get(m) ?? 0) > now;
  return [...models.filter((m) => !busy(m)), ...models.filter(busy)];
}

/**
 * Asks the first model, and brings in the next one when a model fails or
 * hasn't answered after `patienceMs`. The first good answer wins and the rest
 * are cancelled. Google often answers "high demand" for its popular models, or
 * leaves the request hanging, so one model alone isn't dependable.
 */
export function firstToAnswer<T>(
  models: string[],
  run: (model: string, controller: AbortController) => Promise<T>,
  { patienceMs, totalMs }: { patienceMs: number; totalMs: number },
): Promise<T> {
  const queue = byHealth(models);
  return new Promise<T>((resolve, reject) => {
    const running = new Map<string, AbortController>();
    let settled = false;
    let patience: ReturnType<typeof setTimeout> | undefined;

    const settle = (winner?: string) => {
      settled = true;
      clearTimeout(patience);
      clearTimeout(deadline);
      for (const [model, controller] of running) if (model !== winner) controller.abort();
    };
    const deadline = setTimeout(() => {
      settle();
      reject(new Error(`No model answered within ${totalMs / 1000} seconds`));
    }, totalMs);

    const startNext = () => {
      clearTimeout(patience);
      const model = queue.shift();
      if (!model) return;
      const controller = new AbortController();
      running.set(model, controller);
      patience = setTimeout(() => {
        busyUntil.set(model, Date.now() + BUSY_MS);
        console.warn(`${model} is slow to answer.`);
        startNext();
      }, patienceMs);

      run(model, controller).then(
        (answer) => {
          if (settled) return;
          busyUntil.delete(model);
          settle(model);
          resolve(answer);
        },
        (err) => {
          if (settled) return;
          running.delete(model);
          busyUntil.set(model, Date.now() + BUSY_MS);
          console.warn(`${model} failed: ${err instanceof Error ? err.message.slice(0, 200) : err}`);
          if (queue.length) startNext();
          else if (!running.size) {
            settle();
            reject(err);
          }
        },
      );
    };
    startNext();
  });
}
