import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { WizardStateService } from './wizard-state.service';
import { PrediccionResponse } from '../models/cotizacion.models';
import { Cliente } from '../../clientes/models/cliente.model';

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

describe('WizardStateService - payload compartido', () => {
  let httpMock: HttpTestingController;
  let service: WizardStateService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [WizardStateService, provideHttpClient(), provideHttpClientTesting()],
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

    expect(predicho.cantidadCasilleros, 'cantidadCasilleros enviada al ML').toBe(2);

    service.prediccion.set(prediccion);
    service.clienteSeleccionado.set({ idCliente: 77 } as Cliente);
    service.confirmar();
    const confirmado = httpMock.expectOne((r) => r.url.endsWith('/confirmar')).request.body;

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
});
