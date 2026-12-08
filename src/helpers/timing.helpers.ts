export type DebouncedFunction<TArgs extends unknown[]> = ((...args: TArgs) => void) & {
  cancel: () => void;
  flush: (...args: TArgs) => void;
};

export type ThrottledFunction<TArgs extends unknown[]> = ((...args: TArgs) => void) & {
  cancel: () => void;
};

export const debounce = <TArgs extends unknown[]>(
  callback: (...args: TArgs) => void,
  delayMs: number
): DebouncedFunction<TArgs> => {
  let timeoutId: ReturnType<typeof setTimeout> | null = null;
  let latestArgs: TArgs | null = null;

  const invoke = () => {
    if (!latestArgs) {
      return;
    }

    const argsToRun = latestArgs;
    latestArgs = null;
    callback(...argsToRun);
  };

  const debounced = ((...args: TArgs) => {
    latestArgs = args;

    if (timeoutId) {
      clearTimeout(timeoutId);
    }

    timeoutId = setTimeout(() => {
      timeoutId = null;
      invoke();
    }, delayMs);
  }) as DebouncedFunction<TArgs>;

  debounced.cancel = () => {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }

    timeoutId = null;
    latestArgs = null;
  };

  debounced.flush = (...args: TArgs) => {
    latestArgs = args;

    if (timeoutId) {
      clearTimeout(timeoutId);
      timeoutId = null;
    }

    invoke();
  };

  return debounced;
};

export const throttle = <TArgs extends unknown[]>(
  callback: (...args: TArgs) => void,
  intervalMs: number
): ThrottledFunction<TArgs> => {
  let lastInvocationTime = 0;
  let timeoutId: ReturnType<typeof setTimeout> | null = null;
  let queuedArgs: TArgs | null = null;

  const throttled = ((...args: TArgs) => {
    const now = Date.now();
    const remainingMs = intervalMs - (now - lastInvocationTime);

    if (remainingMs <= 0) {
      if (timeoutId) {
        clearTimeout(timeoutId);
        timeoutId = null;
      }

      lastInvocationTime = now;
      queuedArgs = null;
      callback(...args);
      return;
    }

    queuedArgs = args;

    if (!timeoutId) {
      timeoutId = setTimeout(() => {
        timeoutId = null;

        if (!queuedArgs) {
          return;
        }

        lastInvocationTime = Date.now();
        const argsToRun = queuedArgs;
        queuedArgs = null;
        callback(...argsToRun);
      }, remainingMs);
    }
  }) as ThrottledFunction<TArgs>;

  throttled.cancel = () => {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }

    timeoutId = null;
    queuedArgs = null;
  };

  return throttled;
};
