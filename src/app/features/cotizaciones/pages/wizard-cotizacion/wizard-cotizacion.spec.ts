import { registerLocaleData } from '@angular/common';
import localeEsCL from '@angular/common/locales/es-CL';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { vi } from 'vitest';
import { WizardCotizacion } from './wizard-cotizacion';
import { WizardStateService } from '../../services/wizard-state.service';
import { Cliente } from '../../../clientes/models/cliente.model';
import { PrediccionResponse } from '../../models/cotizacion.models';

registerLocaleData(localeEsCL);

const clienteNuevo: Cliente = {
  idCliente: 77,
  razonSocial: 'Cliente Creado',
  rut: '12.345.678-9',
  telefono: null,
  correo: 'creado@example.com',
  direccion: null,
  ciudad: null,
  comuna: null,
  estado: true,
  fechaCreacion: '2026-11-28T00:00:00Z',
};

const prediccion: PrediccionResponse = {
  costoFabricacionUnitario: 100000,
  precioVentaSugerido: 160000,
  confianzaR2: 0.91,
  modelo: 'regresion',
  aplicaDescuento: true,
  descuentoSugeridoMin: 3,
  descuentoSugeridoMax: 5,
  total: 160000,
  mape: 14.1,
  mapeEsperadoPct: 12.5,
  mapeMedianaPct: 11.8,
  errorPromedioMape: 14.1,
};

describe('WizardCotizacion - crear cliente desde la búsqueda', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [WizardCotizacion],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
  });

  it('ofrece crear cliente cuando la búsqueda no tiene resultados y abre el formulario', async () => {
    const fixture = TestBed.createComponent(WizardCotizacion);
    const component = fixture.componentInstance;

    component.clientes.set([]);
    component.busquedaCliente.set('Cliente que no existe');
    component.mostrarListaClientes.set(true);
    fixture.detectChanges();

    const boton = (fixture.nativeElement as HTMLElement).querySelector(
      'button.crear-cliente'
    ) as HTMLButtonElement | null;

    expect(boton?.textContent).toContain('Crear nuevo cliente');

    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    boton!.click();

    expect(navigate).toHaveBeenCalledWith(['/clientes/nuevo'], {
      queryParams: { returnUrl: '/cotizaciones/nueva' },
    });
  });
});

describe('WizardCotizacion - retorno desde el alta de cliente', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [WizardCotizacion],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { queryParamMap: convertToParamMap({ clienteId: '77' }) },
          },
        },
      ],
    }).compileComponents();
  });

  it('deja preseleccionado el cliente recién creado al volver al wizard', () => {
    const fixture = TestBed.createComponent(WizardCotizacion);
    const state = fixture.debugElement.injector.get(WizardStateService);

    fixture.detectChanges();

    const http = TestBed.inject(HttpTestingController);
    const peticion = http.expectOne((req) => req.url.endsWith('/api/clientes/77'));
    peticion.flush(clienteNuevo);

    expect(state.clienteSeleccionado()?.idCliente).toBe(77);
    expect(state.busquedaCliente()).toBe('Cliente Creado');
  });
});

describe('WizardCotizacion - íconos de información', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [WizardCotizacion],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
  });

  it('muestra una explicación al pulsar el ícono del paso 3', () => {
    const fixture = TestBed.createComponent(WizardCotizacion);
    const component = fixture.componentInstance;
    component.prediccion.set(prediccion);
    component.paso.set(3);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const boton = el.querySelector('button[data-info="costoML"]') as HTMLButtonElement;
    expect(boton).not.toBeNull();

    boton.dispatchEvent(new MouseEvent('mouseenter'));
    fixture.detectChanges();

    expect(el.querySelector('.info-tooltip')?.textContent).toContain('Machine Learning');
  });

  it('muestra una explicación al pulsar el ícono del paso 4', () => {
    const fixture = TestBed.createComponent(WizardCotizacion);
    const component = fixture.componentInstance;
    component.prediccion.set(prediccion);
    component.paso.set(4);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const boton = el.querySelector('button[data-info="descuento"]') as HTMLButtonElement;
    expect(boton).not.toBeNull();

    boton.dispatchEvent(new MouseEvent('mouseenter'));
    fixture.detectChanges();

    expect(el.querySelector('.info-tooltip')?.textContent).toContain('regla comercial');
  });

  it('muestra el detalle al pasar el puntero y lo oculta al salir', () => {
    const fixture = TestBed.createComponent(WizardCotizacion);
    const component = fixture.componentInstance;
    component.prediccion.set(prediccion);
    component.paso.set(4);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const boton = el.querySelector('button[data-info="descuento"]') as HTMLButtonElement;

    boton.dispatchEvent(new MouseEvent('mouseenter'));
    fixture.detectChanges();
    expect(el.querySelector('.info-tooltip')?.textContent).toContain('regla comercial');

    boton.dispatchEvent(new MouseEvent('mouseleave'));
    fixture.detectChanges();
    expect(el.querySelector('.info-tooltip')).toBeNull();
  });

  it('muestra la cantidad arriba del costo estimado en el paso 3', () => {
    const fixture = TestBed.createComponent(WizardCotizacion);
    const component = fixture.componentInstance;
    component.form.update((f) => ({ ...f, cantidad: 12 }));
    component.prediccion.set(prediccion);

    for (const paso of [3]) {
      component.paso.set(paso);
      fixture.detectChanges();
      const el = fixture.nativeElement as HTMLElement;
      const filas = Array.from(el.querySelectorAll('.estimacion .est-fila'));
      const etiqueta = (fila: Element) =>
        (fila.querySelector('.est-label')?.textContent ?? '').replace(/\s+/g, ' ').trim();
      const valor = (fila: Element) =>
        (fila.querySelector('.est-valor')?.textContent ?? '').replace(/\s+/g, ' ').trim();

      expect(etiqueta(filas[0])).toBe('Cantidad');
      expect(valor(filas[0])).toBe('12 unidades');
      expect(etiqueta(filas[1])).toContain('Costo de fabricación estimado (ML)');
      expect(etiqueta(filas[1])).not.toContain('Cantidad');
    }
  });

  it('muestra una explicación al pasar el puntero por el ícono de cantidad', () => {
    const fixture = TestBed.createComponent(WizardCotizacion);
    const component = fixture.componentInstance;
    component.prediccion.set(prediccion);
    component.paso.set(3);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const boton = el.querySelector('button[data-info="cantidad"]') as HTMLButtonElement;
    expect(boton).not.toBeNull();

    boton.dispatchEvent(new MouseEvent('mouseenter'));
    fixture.detectChanges();
    expect(el.querySelector('.info-tooltip')?.textContent).toContain('paso Producto');
  });

  it('muestra el costo ML y el precio sugerido, sin costo de fabricación total, en los pasos 3 y 4', () => {
    const fixture = TestBed.createComponent(WizardCotizacion);
    const component = fixture.componentInstance;
    component.form.update((f) => ({ ...f, cantidad: 12 }));
    component.prediccion.set(prediccion);

    for (const paso of [3, 4]) {
      component.paso.set(paso);
      fixture.detectChanges();

      const el = fixture.nativeElement as HTMLElement;
      const filas = Array.from(el.querySelectorAll('.estimacion .est-fila'));
      const etiqueta = (fila: Element) =>
        (fila.querySelector('.est-label')?.textContent ?? '').replace(/\s+/g, ' ').trim();
      const numero = (fila: Element) =>
        (fila.querySelector('.est-valor')?.textContent ?? '').replace(/\D/g, '');
      const filaCon = (texto: string) =>
        filas.find((fila) => etiqueta(fila).includes(texto)) as Element | undefined;

      expect(filaCon('Costo de fabricación total')).toBeUndefined();
      expect(el.querySelector('button[data-info="costoTotal"]')).toBeNull();

      const ml = filaCon('Costo de fabricación estimado (ML)');
      expect(ml).toBeDefined();
      expect(numero(ml!)).toBe('100000');

      const precio = filaCon('Precio de venta sugerido');
      expect(etiqueta(precio!)).not.toContain('(total)');
      expect(numero(precio!)).toBe('160000');
    }
  });

  it('resalta el margen de error promedio en verde en el paso 4', () => {
    const fixture = TestBed.createComponent(WizardCotizacion);
    const component = fixture.componentInstance;
    component.prediccion.set(prediccion);
    component.paso.set(4);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const filas = Array.from(el.querySelectorAll('.estimacion .est-fila'));
    const filaCon = (texto: string) =>
      filas.find((fila) =>
        (fila.querySelector('.est-label')?.textContent ?? '').includes(texto),
      );
    const margen = filaCon('Margen de error promedio');

    expect(margen?.classList.contains('destacada')).toBe(true);
    expect(margen?.classList.contains('verde')).toBe(true);
    expect(margen?.querySelector('.est-valor')?.textContent).toMatch(/12[.,]50/);
  });
});

describe('WizardCotizacion - íconos de Zócalo o patas', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [WizardCotizacion],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
  });

  it('dibuja un ícono distinto para Zócalo y para Patas', () => {
    const fixture = TestBed.createComponent(WizardCotizacion);
    const component = fixture.componentInstance;

    component.bases.set([
      { idBase: 1, nombre: 'Zócalo' },
      { idBase: 2, nombre: 'Patas' },
    ]);
    component.paso.set(2);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const tarjeta = Array.from(el.querySelectorAll('.acc-card')).find((card) =>
      (card.querySelector('h3')?.textContent ?? '').includes('Zócalo'),
    ) as HTMLElement | undefined;

    expect(tarjeta).toBeDefined();

    const etiquetas = Array.from(tarjeta!.querySelectorAll('label.opcion'));
    expect(etiquetas.map((e) => e.textContent?.trim())).toEqual(['Zócalo', 'Patas']);

    const [zocalo, patas] = etiquetas.map((e) => e.querySelector('svg')?.innerHTML ?? '');

    // Las patas son dos apoyos verticales; el zócalo es una moldura horizontal.
    expect(patas).toContain('M6.5 15');
    expect(zocalo).not.toContain('M6.5 15');
    expect(zocalo).not.toBe(patas);
  });
});

describe('WizardCotizacion - guardado de totales', () => {
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    sessionStorage.setItem(
      'cotizacion_user',
      JSON.stringify({
        user: { idUsuario: 9, nombre: 'Test', rol: 'ADMIN' },
        expiresAt: Date.now() + 60_000,
      }),
    );
    await TestBed.configureTestingModule({
      imports: [WizardCotizacion],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    sessionStorage.removeItem('cotizacion_user');
  });

  it('no envía precios calculados al confirmar y sí el usuario de la sesión', () => {
    const fixture = TestBed.createComponent(WizardCotizacion);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    component.form.update((f) => ({ ...f, cantidad: 12 }));
    component.prediccion.set(prediccion);
    component.seleccionarCliente(clienteNuevo);
    component.confirmar();

    const req = httpMock.expectOne((r) => r.url.endsWith('/confirmar'));
    expect(req.request.body.costoFabricacionUnitario).toBeUndefined();
    expect(req.request.body.costoFabricacionTotal).toBeUndefined();
    expect(req.request.body.precioVentaSugerido).toBeUndefined();
    expect(req.request.body.idUsuario).toBeUndefined();
    expect(req.request.params.get('idUsuario')).toBe('9');
    expect(req.request.params.get('idCliente')).toBe('77');

    req.flush({
      costoFabricacionUnitario: 100000,
      precioVentaSugerido: 3000000,
      confianzaR2: 0.91,
      modelo: 'regresion',
      aplicaDescuento: true,
      descuentoSugeridoMin: 3,
      descuentoSugeridoMax: 5,
      mapeEsperadoPct: 12.5,
      mapeMedianaPct: 11.8,
    });
  });
});

describe('WizardCotizacion - terminología de estimación', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [WizardCotizacion],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
  });

  it('titula el flujo como Nueva estimación', () => {
    const fixture = TestBed.createComponent(WizardCotizacion);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelector('h1')?.textContent?.trim()).toBe('Nueva estimación');
    expect((el.textContent ?? '').toLowerCase()).not.toContain('cotización');
  });
});
