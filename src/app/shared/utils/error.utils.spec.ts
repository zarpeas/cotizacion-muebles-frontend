import { HttpErrorResponse } from '@angular/common/http';
import { mensajeError } from './error.utils';

describe('mensajeError', () => {
  it('usa el mensaje que envía el backend cuando existe', () => {
    const error = new HttpErrorResponse({
      status: 409,
      error: { message: 'Ya existe un cliente con ese documento RUT' },
    });

    expect(mensajeError(error)).toBe('Ya existe un cliente con ese documento RUT');
  });

  it('explica la sesión expirada cuando el 401 no trae mensaje', () => {
    const error = new HttpErrorResponse({
      status: 401,
      error: { timestamp: '2026-12-01', status: 401, error: 'Unauthorized', path: '/api/cotizacion' },
    });

    expect(mensajeError(error)).toBe('Tu sesión expiró. Inicia sesión nuevamente.');
  });

  it('explica la falta de permisos cuando el 403 no trae mensaje', () => {
    const error = new HttpErrorResponse({
      status: 403,
      error: { timestamp: '2026-12-01', status: 403, error: 'Forbidden', path: '/api/clientes/5' },
    });

    expect(mensajeError(error)).toBe('No tienes permisos para realizar esta acción.');
  });

  it('nunca muestra el texto técnico de Angular al usuario', () => {
    const error = new HttpErrorResponse({
      status: 400,
      statusText: 'Bad Request',
      url: 'http://localhost:8080/api/clientes',
    });

    expect(mensajeError(error)).not.toContain('Http failure response');
    expect(mensajeError(error)).toBe('Ocurrió un error inesperado. Intenta nuevamente.');
  });

  it('respeta el fallback que recibe', () => {
    expect(mensajeError({}, 'Error al guardar')).toBe('Error al guardar');
  });
});
