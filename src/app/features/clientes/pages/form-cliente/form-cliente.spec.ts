import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { vi } from 'vitest';
import { FormCliente } from './form-cliente';
import { Cliente } from '../../models/cliente.model';

describe('FormCliente - retorno a la cotización', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FormCliente],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: convertToParamMap({}),
              queryParamMap: convertToParamMap({ returnUrl: '/cotizaciones/nueva' }),
            },
          },
        },
      ],
    }).compileComponents();
  });

  it('vuelve al wizard con el id del cliente recién registrado', () => {
    const fixture = TestBed.createComponent(FormCliente);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    component.form.patchValue({
      razonSocial: 'Cliente Creado',
      rut: '12.345.678-9',
      correo: 'creado@example.com',
    });

    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    component.onSubmit();

    const cliente: Cliente = {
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
    const peticion = TestBed.inject(HttpTestingController).expectOne(
      (req) => req.method === 'POST' && req.url.endsWith('/api/clientes')
    );
    peticion.flush(cliente);

    expect(navigate).toHaveBeenCalledWith(['/cotizaciones/nueva'], {
      queryParams: { clienteId: 77 },
    });
  });
});

describe('FormCliente - alta sin retorno a cotización', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FormCliente],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: convertToParamMap({}),
              queryParamMap: convertToParamMap({}),
            },
          },
        },
      ],
    }).compileComponents();
  });

  it('vuelve al listado de clientes como antes', () => {
    const fixture = TestBed.createComponent(FormCliente);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    component.form.patchValue({
      razonSocial: 'Cliente Normal',
      rut: '98.765.432-1',
      correo: 'normal@example.com',
    });

    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    component.onSubmit();

    const peticion = TestBed.inject(HttpTestingController).expectOne(
      (req) => req.method === 'POST' && req.url.endsWith('/api/clientes')
    );
    peticion.flush({
      idCliente: 78,
      razonSocial: 'Cliente Normal',
      rut: '98.765.432-1',
      telefono: null,
      correo: 'normal@example.com',
      direccion: null,
      ciudad: null,
      comuna: null,
      estado: true,
      fechaCreacion: '2026-11-28T00:00:00Z',
    } satisfies Cliente);

    expect(navigate).toHaveBeenCalledWith(['/clientes']);
  });
});
