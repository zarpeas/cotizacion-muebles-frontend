import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { CotizacionService } from './cotizacion';
import { MuebleConfirmacionInput } from '../models/cotizacion.models';

describe('CotizacionService - confirmación segura', () => {
  let service: CotizacionService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(CotizacionService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('envía idCliente y el usuario de la sesión, sin precios calculados', () => {
    const payload: MuebleConfirmacionInput = {
      idCategoriaProducto: 1,
      alto: 180,
      ancho: 90,
      fondo: 50,
      cantidad: 2,
      techoInclinado: 0,
    };

    service.confirmar(payload, 12, 9).subscribe();

    const request = http.expectOne((r) => r.url.endsWith('/confirmar'));
    expect(request.request.method).toBe('POST');
    expect(request.request.params.get('idCliente')).toBe('12');
    expect(request.request.params.get('idUsuario')).toBe('9');
    expect(request.request.body.idUsuario).toBeUndefined();
    expect(request.request.body.costoFabricacionUnitario).toBeUndefined();
    expect(request.request.body.costoFabricacionTotal).toBeUndefined();
    expect(request.request.body.precioVentaSugerido).toBeUndefined();

    request.flush({
      costoFabricacionUnitario: 100000,
      precioVentaSugerido: 150000,
      confianzaR2: 0.9,
      modelo: 'regresion',
      aplicaDescuento: false,
      descuentoSugeridoMin: 0,
      descuentoSugeridoMax: 0,
      mapeEsperadoPct: 10,
      mapeMedianaPct: 10,
    });
  });
});
