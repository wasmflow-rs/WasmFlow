export function warn(message: string): void {
  if (typeof console !== 'undefined') {
    console.warn(`[WasmFlow Vue]: ${message}`);
  }
}

export function devWarn(id: string, message?: string): void {
  if (typeof process !== 'undefined' && process.env?.NODE_ENV === 'production') {
    return;
  }
  warn(message ? `[${id}] ${message}` : id);
}
