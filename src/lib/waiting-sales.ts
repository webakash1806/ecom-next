// Orders placed or paid in this browser that may still have to be reported as a sale.
const STORAGE_KEY = 'etasi:waiting-sales';
const KEEP_MS = 7 * 24 * 60 * 60 * 1000;

type Waiting = Record<string, number>;

const read = (): Waiting => {
  try {
    const all = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as Waiting;
    return Object.fromEntries(Object.entries(all).filter(([, at]) => Date.now() - at < KEEP_MS));
  } catch {
    return {};
  }
};

const write = (waiting: Waiting): void => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(waiting));
  } catch {
    // Storage is off: the backend still reports the sale.
  }
};

export const readWaitingSales = (): number[] => Object.keys(read()).map(Number);

export const rememberSale = (orderId: number): void => write({ [orderId]: Date.now(), ...read() });

export const forgetSale = (orderId: number): void => {
  const { [orderId]: _done, ...rest } = read();
  write(rest);
};
