import { registerLocaleData } from '@angular/common';
import localeEsCL from '@angular/common/locales/es-CL';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { DetalleCotizacion } from './detalle-cotizacion';
import { CotizacionService } from '../../services/cotizacion';
import { ToastService } from '../../../../shared/services/toast.service';
import { CotizacionDetalle } from '../../models/cotizacion.models';

registerLocaleData(localeEsCL);

function crearDetalle(
  costoFabricacionUni?: number,
  costoFabricacion: number | null = null,
): CotizacionDetalle {
  return {
    idCotizacion: 1,
    numeroCotizacion: 'COT-2026-0001',
    fechaCotizacion: '2026-11-30T10:00:00Z',
    estado: 'Pendiente',
    observaciones: null,
    clienteRazonSocial: 'Cliente Uno',
    clienteRut: '12.345.678-9',
    clienteCorreo: 'cliente@example.com',
    clienteTelefono: '+56 9 1234 5678',
    categoria: 'Locker',
    cantidad: 12,
    altoCm: 180,
    anchoCm: 80,
    fondoCm: 40,
    espesor: '1.5 mm',
    color: 'Gris',
    cerradura: 'Simple',
    base: 'Base A',
    tipoPuerta: 'Puerta simple',
    cantidadPuertas: 2,
    cantidadBandejas: 0,
    techoInclinado: false,
    costoFabricacionUni,
    costoFabricacion,
    markupAplicado: 2.5,
    confianzaMl: 90,
    precioVentaSugerido: 3000000,
    montoTotal: 3000000,
    errorPromedioMape: 8.5,
    cantidadCasilleros: 0,
  };
}

const cancelar = vi.fn(() => of(void 0));

function configurar(
  detalle: CotizacionDetalle,
): ComponentFixture<DetalleCotizacion> {
  TestBed.configureTestingModule({
    imports: [DetalleCotizacion],
    providers: [
      provideRouter([]),
      {
        provide: ActivatedRoute,
        useValue: { snapshot: { paramMap: convertToParamMap({ id: 1 }) } },
      },
      { provide: CotizacionService, useValue: { obtener: () => of(detalle), cancelar } },
      { provide: ToastService, useValue: { success: () => {}, error: () => {} } },
    ],
  });
  const fixture = TestBed.createComponent(DetalleCotizacion);
  fixture.detectChanges();
  return fixture;
}

function valorFila(
  fixture: ComponentFixture<DetalleCotizacion>,
  etiqueta: string,
): HTMLElement | undefined {
  const filas = Array.from(
    (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>('.fin-row'),
  );
  return filas.find((fila) => fila.querySelector('.label')?.textContent?.includes(etiqueta));
}

describe('DetalleCotizacion - costo de fabricación estimado', () => {
  it('muestra solo el costo estimado, sin filas de unitario ni total', () => {
    const fixture = configurar(crearDetalle(100000));

    const estimado = valorFila(fixture, 'Costo de fabricación estimado');

    expect(estimado?.querySelector('.value')?.textContent).toContain('100.000');
    expect(valorFila(fixture, 'Costo de fabricación unitario')).toBeUndefined();
    expect(valorFila(fixture, 'Costo de fabricación total')).toBeUndefined();
  });

  it('usa costo_fabricacion como estimado cuando no hay costo_fabricacion_uni', () => {
    const fixture = configurar(crearDetalle(undefined, 1200000));

    const estimado = valorFila(fixture, 'Costo de fabricación estimado');

    expect(estimado?.querySelector('.value')?.textContent).toContain('1.200.000');
  });

  it('calcula el precio sugerido como costo unitario por markup', () => {
    const fixture = configurar(crearDetalle(100000));
    fixture.componentInstance.abrirEdicionEstimacion();

    expect(fixture.componentInstance.precioCalculado()).toBe(250000);
  });

  it('no multiplica el precio sugerido por la cantidad', () => {
    const detalle = crearDetalle(100000);
    detalle.cantidad = 3;
    const fixture = configurar(detalle);
    fixture.componentInstance.abrirEdicionEstimacion();

    expect(fixture.componentInstance.precioCalculado()).toBe(250000);
  });

  it('siembra la reestimación con el unitario del registro nuevo', () => {
    const fixture = configurar(crearDetalle(100000));

    fixture.componentInstance.abrirEdicionEstimacion();

    expect(fixture.componentInstance.costoEditado()).toBe(100000);
  });

  it('muestra el monto editado como costo estimado vigente, sin total', () => {
    const detalle = crearDetalle(100000);
    // Tras reestimar, costo_fabricacion guarda el monto editado (unitario) y
    // costo_fabricacion_uni conserva el estimado ML original como histórico.
    detalle.costoFabricacion = 150000;

    const fixture = configurar(detalle);

    const estimado = valorFila(fixture, 'Costo de fabricación estimado');

    expect(estimado?.querySelector('.value')?.textContent).toContain('150.000');
    expect(valorFila(fixture, 'Costo de fabricación unitario')).toBeUndefined();
    expect(valorFila(fixture, 'Costo de fabricación total')).toBeUndefined();
  });

  it('siembra la reestimación con el monto editado vigente', () => {
    const detalle = crearDetalle(100000);
    detalle.costoFabricacion = 150000;
    const fixture = configurar(detalle);

    fixture.componentInstance.abrirEdicionEstimacion();

    expect(fixture.componentInstance.costoEditado()).toBe(150000);
  });
});

describe('DetalleCotizacion - terminología de estimación', () => {
  it('usa estimación en los botones de aceptar y rechazar', () => {
    const fixture = configurar(crearDetalle(100000));
    const el = fixture.nativeElement as HTMLElement;
    const botones = Array.from(el.querySelectorAll('button')).map((b) =>
      (b.textContent ?? '').replace(/\s+/g, ' ').trim(),
    );

    expect(botones).toContain('Aceptar estimación');
    expect(botones).toContain('Rechazar estimación');
    expect((el.textContent ?? '').toLowerCase()).not.toContain('cotización');
  });
});

describe('DetalleCotizacion - motivo de rechazo', () => {
  beforeEach(() => {
    cancelar.mockClear();
  });

  it('ofrece los motivos en un combobox, sin campo de texto libre', () => {
    const fixture = configurar(crearDetalle(100000));
    fixture.componentInstance.abrirModalCancelar();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;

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
    const fixture = configurar(crearDetalle(100000));
    fixture.componentInstance.abrirModalCancelar();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const select = el.querySelector(
      'select[data-testid="motivo-rechazo"]',
    ) as HTMLSelectElement;
    select.value = 'Precio no competitivo';
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    fixture.componentInstance.confirmarCancelacion();

    expect(cancelar).toHaveBeenCalledWith(1, 'Precio no competitivo');
  });
});
