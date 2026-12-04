import { registerLocaleData } from '@angular/common';
import localeEsCL from '@angular/common/locales/es-CL';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { ListaCotizaciones } from './lista-cotizaciones';
import { CotizacionService } from '../../services/cotizacion';
import { ToastService } from '../../../../shared/services/toast.service';
import { AuthService } from '../../../../core/services/auth.service';
import { CotizacionResumen } from '../../models/cotizacion.models';

registerLocaleData(localeEsCL);

const cotizaciones: CotizacionResumen[] = [
  {
    idCotizacion: 1,
    numeroCotizacion: 'COT-2026-0001',
    fechaCotizacion: '2026-11-20T10:00:00Z',
    clienteNombre: 'Cliente Uno',
    productoFamilia: 'lockers',
    montoTotal: 100000,
    estado: 'pendiente',
    motivo: null,
    idUsuario: 1,
    usuarioNombre: 'Ana Pérez',
  },
  {
    idCotizacion: 2,
    numeroCotizacion: 'COT-2026-0002',
    fechaCotizacion: '2026-11-21T10:00:00Z',
    clienteNombre: 'Cliente Dos',
    productoFamilia: 'lockers',
    montoTotal: 200000,
    estado: 'aprobado',
    motivo: null,
    idUsuario: 2,
    usuarioNombre: 'Bruno Díaz',
  },
];

const cancelar = vi.fn(() => of(void 0));

function configurar(rol: 'ADMIN' | 'USUARIO', datos: CotizacionResumen[] = cotizaciones): void {
  TestBed.configureTestingModule({
    imports: [ListaCotizaciones],
    providers: [
      provideRouter([]),
      { provide: CotizacionService, useValue: { listar: () => of(datos), cancelar } },
      { provide: ToastService, useValue: { success: () => {}, error: () => {} } },
      { provide: AuthService, useValue: { user: signal({ rol }) } },
    ],
  });
}

describe('ListaCotizaciones - usuario asignado', () => {
  beforeEach(() => configurar('ADMIN'));

  it('muestra la columna con el usuario asignado de cada cotización', () => {
    const fixture = TestBed.createComponent(ListaCotizaciones);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    const cabeceras = Array.from(el.querySelectorAll('thead th')).map((th) =>
      (th.textContent ?? '').trim(),
    );
    expect(cabeceras).toContain('Usuario asignado');
    expect(el.querySelector('tbody tr')?.textContent).toContain('Ana Pérez');
  });

  it('filtra por usuario asignado cuando el rol es ADMIN', () => {
    const fixture = TestBed.createComponent(ListaCotizaciones);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const select = el.querySelector(
      'select[data-testid="filtro-usuario"]',
    ) as HTMLSelectElement | null;

    expect(select).not.toBeNull();
    expect(Array.from(select!.options).map((o) => o.textContent?.trim())).toContain('Bruno Díaz');

    select!.value = '2';
    select!.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    const filas = el.querySelectorAll('tbody tr');
    expect(filas).toHaveLength(1);
    expect(filas[0].textContent).toContain('COT-2026-0002');
  });
});

describe('ListaCotizaciones - filtro de usuario para no admin', () => {
  beforeEach(() => configurar('USUARIO'));

  it('habilita el filtro de usuario asignado también para el asesor', () => {
    const fixture = TestBed.createComponent(ListaCotizaciones);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const select = el.querySelector(
      'select[data-testid="filtro-usuario"]',
    ) as HTMLSelectElement | null;

    expect(select).not.toBeNull();
    expect(Array.from(select!.options).map((o) => o.textContent?.trim())).toContain('Bruno Díaz');

    select!.value = '2';
    select!.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    const filas = el.querySelectorAll('tbody tr');
    expect(filas).toHaveLength(1);
    expect(filas[0].textContent).toContain('COT-2026-0002');
  });
});

describe('ListaCotizaciones - acciones por estado', () => {
  const catalogo: CotizacionResumen[] = [
    { ...cotizaciones[0], idCotizacion: 1, numeroCotizacion: 'COT-2026-0001', estado: 'Pendiente' },
    { ...cotizaciones[0], idCotizacion: 2, numeroCotizacion: 'COT-2026-0002', estado: 'APROBADO' },
    { ...cotizaciones[0], idCotizacion: 3, numeroCotizacion: 'COT-2026-0003', estado: 'RECHAZADA' },
    { ...cotizaciones[0], idCotizacion: 4, numeroCotizacion: 'COT-2026-0004', estado: 'Cancelada' },
  ];

  beforeEach(() => configurar('ADMIN', catalogo));

  function filasConBotonRechazar(): string[] {
    const fixture = TestBed.createComponent(ListaCotizaciones);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    return Array.from(el.querySelectorAll('tbody tr'))
      .filter((fila) => fila.querySelector('button[title="Rechazar estimación"]') !== null)
      .map((fila) => (fila.textContent ?? '').trim());
  }

  it('solo ofrece rechazar mientras la cotización está pendiente', () => {
    const filas = filasConBotonRechazar();

    expect(filas).toHaveLength(1);
    expect(filas[0]).toContain('COT-2026-0001');
  });
});

describe('ListaCotizaciones - terminología de estimación', () => {
  beforeEach(() => configurar('ADMIN'));

  it('usa estimación en el título y en los textos de la lista', () => {
    const fixture = TestBed.createComponent(ListaCotizaciones);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const texto = (el.textContent ?? '').toLowerCase();

    expect(el.querySelector('h1')?.textContent?.trim()).toBe('Estimaciones');
    expect(texto).toContain('nueva estimación');
    expect(texto).toContain('total de estimaciones');
    expect(texto).not.toContain('cotización');
  });
});

describe('ListaCotizaciones - motivo de rechazo', () => {
  beforeEach(() => {
    cancelar.mockClear();
    configurar('ADMIN', [cotizaciones[0]]);
  });

  function abrirModal(fixture: ReturnType<typeof TestBed.createComponent>): HTMLElement {
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const boton = el.querySelector('button[title="Rechazar estimación"]') as HTMLButtonElement;
    boton.click();
    fixture.detectChanges();
    return el;
  }

  it('ofrece los motivos en un combobox, sin campo de texto libre', () => {
    const fixture = TestBed.createComponent(ListaCotizaciones);
    const el = abrirModal(fixture);

    expect(el.querySelector('textarea')).toBeNull();
    const select = el.querySelector(
      'select[data-testid="motivo-rechazo"]',
    ) as HTMLSelectElement | null;
    expect(select).not.toBeNull();
    expect(Array.from(select!.options).map((o) => o.textContent?.trim())).toEqual([
      'Selecciona un motivo',
      'Precio no competitivo',
      'Tiempo de entrega no cumple',
      'Sin respuesta del cliente',
      'Error en la estimación',
      'Cliente eligió otra compra',
      'Otro / no especificado',
    ]);
  });

  it('envía al backend el motivo seleccionado en la lista', () => {
    const fixture = TestBed.createComponent(ListaCotizaciones);
    const el = abrirModal(fixture);

    const select = el.querySelector(
      'select[data-testid="motivo-rechazo"]',
    ) as HTMLSelectElement;
    select.value = 'Tiempo de entrega no cumple';
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    const confirmar = el.querySelector('.modal-footer .btn-peligro') as HTMLButtonElement;
    expect(confirmar.disabled).toBe(false);
    confirmar.click();

    expect(cancelar).toHaveBeenCalledWith(1, 'Tiempo de entrega no cumple');
  });
});
