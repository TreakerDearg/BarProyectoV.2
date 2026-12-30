/**
 * Extrae el mensaje real de errores devueltos por `src/services/api.ts`
 * (objetos planos `{ message, status, data }`), Axios o instancias de `Error`.
 */
export function extractApiErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message.trim()) {
    return err.message.trim();
  }
  if (err && typeof err === "object") {
    const record = err as {
      message?: unknown;
      response?: { data?: { message?: unknown } };
    };
    if (typeof record.message === "string" && record.message.trim()) {
      return record.message.trim();
    }
    const nested = record.response?.data?.message;
    if (typeof nested === "string" && nested.trim()) {
      return nested.trim();
    }
  }
  return fallback;
}
