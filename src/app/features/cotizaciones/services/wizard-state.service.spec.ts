import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { of } from 'rxjs';
import { WizardStateService } from './wizard-state.service';
import { PrediccionResponse } from '../models/cotizacion.models';
import { Cliente } from '../../clientes/models/cliente.model';
import { AuthService } from '../../../core/services/auth.service';
import { ReglaMarkupService } from '../../gestion-comercial/services/regla-markup.service';
import { ReglaMarkup } from '../../gestion-comercial/models/regla-markup.model';

const prediccion: PrediccionResponse = {
  costoFabricacionUnitario: 100000,
  precioVentaSugerido: 160000,
  confianzaR2: 0.91,
  modelo: 'regresion',
  aplicaDescuento: false,
  descuentoSugeridoMin: 0,
  descuentoSugeridoMax: 0,
  total: 160000,
  mape: 14.1,
  mapeEsperadoPct: 12.5,
  mapeMedianaPct: 11.8,
  errorPromedioMape: 14.1,
};

const reglasVigentes: ReglaMarkup[] = [
  {
    idReglasMarkup: 1,
    cantidadMin: 1,
    cantidadMax: 5,
    markup: 4,
    aplicaDescuento: false,
    descuentoMinPct: null,
    descuentoMaxPct: null,
    estado: true,
  },
  {
    idReglasMarkup: 2,
    cantidadMin: 6,
    cantidadMax: null,
    markup: 3,
    aplicaDescuento: true,
    descuentoMinPct: 3,
    descuentoMaxPct: 5,
    estado: true,
  },
];

describe('WizardStateService - payload compartido', () => {
  let httpMock: HttpTestingController;
  let service: WizardStateService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        WizardStateService,
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: { user: signal({ idUsuario: 42 }) } },
        { provide: ReglaMarkupService, useValue: { listar: () => of(reglasVigentes) } },
      ],
    });
    service = TestBed.inject(WizardStateService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  it('predecir y confirmar envían los mismos datos del formulario', () => {
    service.form.update((f) => ({
      ...f,
      idCategoriaProducto: 1,
      idBase: 1,
      idCerradura: 1,
      idTipoPuerta: 1,
      idEspesor: 1,
      cantidadCasilleros: 2,
    }));
    service.tiposPuerta.set([{ idTipoPuerta: 1, nombre: 'Puerta simple' } as never]);

    service.predecir();
    const predicho = httpMock.expectOne((r) => r.url.endsWith('/predecir')).request.body;

    expect(predicho.cantidadCasilleros, 'cantidadCasilleros enviada al ML').toBe(0);

    service.prediccion.set(prediccion);
    service.clienteSeleccionado.set({ idCliente: 77 } as Cliente);
    service.confirmar();
    const req = httpMock.expectOne((r) => r.url.endsWith('/confirmar'));
    const confirmado = req.request.body;

    expect(req.request.params.get('idUsuario')).toBe('42');
    expect(req.request.params.get('idCliente')).toBe('77');

    for (const campo of [
      'idCategoriaProducto',
      'idBase',
      'idCerradura',
      'idTipoPuerta',
      'idEspesor',
      'alto',
      'ancho',
      'fondo',
      'cantidad',
      'cantidadPuertas',
      'cantidadCasilleros',
    ]) {
      expect(confirmado[campo], campo).toBe(predicho[campo]);
    }
  });

  it('envía cantidadCasilleros en 0 cuando el tipo de puerta no es sin puerta', () => {
    service.form.update((f) => ({
      ...f,
      idCategoriaProducto: 1,
      idBase: 1,
      idCerradura: 1,
      idTipoPuerta: 1,
      idEspesor: 1,
      cantidadPuertas: 5,
      cantidadCasilleros: 2,
    }));
    service.tiposPuerta.set([{ idTipoPuerta: 1, nombre: 'Puerta lisa' } as never]);

    service.predecir();
    const predicho = httpMock.expectOne((r) => r.url.endsWith('/predecir')).request.body;

    expect(predicho.cantidadCasilleros, 'casilleros con puerta').toBe(0);
    expect(predicho.cantidadPuertas, 'puertas con puerta').toBe(5);
  });

  it('envía cantidadPuertas en 0 y al menos un casillero cuando el tipo de puerta es sin puerta', () => {
    service.form.update((f) => ({
      ...f,
      idCategoriaProducto: 1,
      idBase: 1,
      idCerradura: 1,
      idTipoPuerta: 4,
      idEspesor: 1,
      cantidadPuertas: 5,
      cantidadCasilleros: 0,
    }));
    service.tiposPuerta.set([{ idTipoPuerta: 4, nombre: 'Sin puerta' } as never]);

    service.predecir();
    const predicho = httpMock.expectOne((r) => r.url.endsWith('/predecir')).request.body;

    expect(predicho.cantidadPuertas, 'puertas sin puerta').toBe(0);
    expect(predicho.cantidadCasilleros, 'casilleros sin puerta').toBe(1);
  });

  it('usa el markup y el descuento de la regla vigente para la cantidad', () => {
    service.reglas.set(reglasVigentes);
    service.form.update((f) => ({ ...f, cantidad: 3 }));

    expect(service.reglaActual()?.markup).toBe(4);
    expect(service.markupActual()).toBe(4);
    expect(service.aplicaDescuento()).toBe(false);

    service.form.update((f) => ({ ...f, cantidad: 7 }));

    expect(service.reglaActual()?.markup).toBe(3);
    expect(service.markupActual()).toBe(3);
    expect(service.aplicaDescuento()).toBe(true);
    expect(service.descuentoMinActual()).toBe(3);
    expect(service.descuentoMaxActual()).toBe(5);
  });
});
