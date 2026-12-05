import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { ReglaMarkupService } from './regla-markup.service';
import { ReglaMarkupPayload } from '../models/regla-markup.model';

const payload: ReglaMarkupPayload = {
  cantidadMin: 1,
  cantidadMax: 5,
  markup: 3.5,
  aplicaDescuento: false,
  descuentoMinPct: null,
  descuentoMaxPct: null,
  estado: true,
};

describe('ReglaMarkupService', () => {
  let service: ReglaMarkupService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ReglaMarkupService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('lista las reglas comerciales', () => {
    service.listar().subscribe();
    const req = http.expectOne('/api/reglas-markup');
    expect(req.request.method).toBe('GET');
    req.flush([]);
  });

  it('crea una regla comercial', () => {
    service.crear(payload).subscribe();
    const req = http.expectOne('/api/reglas-markup');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(payload);
    req.flush(payload);
  });

  it('actualiza una regla comercial', () => {
    service.actualizar(7, payload).subscribe();
    const req = http.expectOne('/api/reglas-markup/7');
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(payload);
    req.flush(payload);
  });

  it('cambia el estado de una regla', () => {
    service.cambiarEstado(7, false).subscribe();
    const req = http.expectOne((r) => r.url === '/api/reglas-markup/7/estado');
    expect(req.request.method).toBe('PATCH');
    expect(req.request.params.get('activo')).toBe('false');
    req.flush({ ...payload, estado: false });
  });
});
