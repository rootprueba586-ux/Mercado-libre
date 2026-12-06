// Registro mínimo. `debug` solo escribe en desarrollo cuando DEBUG=true (H2.2).
// Analogía con #ifdef en C: el mismo código se comporta distinto según el entorno,
// sin recompilar a mano. En producción no aparece ningún mensaje de depuración.

function stamp(): string {
  return new Date().toISOString();
}

/** DEBUG activo solo fuera de producción (aunque DEBUG=true). */
export function isDebugEnabled(): boolean {
  return process.env.DEBUG === 'true' && process.env.NODE_ENV !== 'production';
}

export const logger = {
  info(message: string): void {
    console.log(`${stamp()} INFO  ${message}`);
  },
  error(message: string, error?: unknown): void {
    console.error(`${stamp()} ERROR ${message}`, error ?? '');
  },
  debug(message: string): void {
    if (isDebugEnabled()) console.log(`${stamp()} DEBUG ${message}`);
  },
};
