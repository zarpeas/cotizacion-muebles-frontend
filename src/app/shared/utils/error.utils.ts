/**
 * Extrae un mensaje legible de errores HTTP de forma segura.
 *
 * Reglas:
 * 1. El mensaje del backend (`error.message`) es la fuente principal.
 * 2. Si el backend no manda mensaje (401/403 que responde Spring, error de red), se
 *    usa un texto propio por status para que el usuario entienda qué pasó.
 * 3. Nunca se muestra el `message` técnico de `HttpErrorResponse` de Angular
 *    ("Http failure response for ..."): es inglés y no dice nada útil.
 */

const MENSAJES_POR_STATUS: Record<number, string> = {
  0: 'No se pudo conectar con el servidor. Revisa tu conexión e intenta nuevamente.',
  401: 'Tu sesión expiró. Inicia sesión nuevamente.',
  403: 'No tienes permisos para realizar esta acción.',
};

export const MENSAJE_ERROR_GENERICO = 'Ocurrió un error inesperado. Intenta nuevamente.';

export function mensajeError(error: unknown, fallback: string = MENSAJE_ERROR_GENERICO): string {
  if (typeof error === 'string') return error;

  if (error && typeof error === 'object') {
    const externo = error as { status?: unknown; error?: unknown; message?: unknown };

    if (externo.error && typeof externo.error === 'object') {
      const interno = externo.error as { message?: unknown };
      if (typeof interno.message === 'string' && interno.message.trim()) {
        return interno.message;
      }
    }

    if (typeof externo.status === 'number' && MENSAJES_POR_STATUS[externo.status]) {
      return MENSAJES_POR_STATUS[externo.status];
    }

    if (
      typeof externo.message === 'string' &&
      externo.message.trim() &&
      !/^Http failure response/i.test(externo.message)
    ) {
      return externo.message;
    }
  }

  return fallback;
}
