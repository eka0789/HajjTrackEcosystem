/**
 * Bentuk kembalian baku untuk semua server action di admin.
 * Discriminated union `success` memudahkan narrowing di sisi client.
 */
export type ActionResult =
  | { success: true; error?: undefined; warnings?: string[]; message?: string }
  | { success: false; error: string; warnings?: string[]; message?: string };

export function ok(warnings?: string[], message?: string): ActionResult {
  return { success: true, warnings, message };
}

export function fail(error: string): ActionResult {
  return { success: false, error };
}

export function toErrorMessage(error: unknown, fallback = 'Terjadi kesalahan.'): string {
  if (error instanceof Error) return error.message;
  if (typeof error === 'string' && error) return error;
  return fallback;
}
