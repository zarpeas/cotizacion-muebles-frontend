import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { GestionComercial } from './gestion-comercial';
import { ReglaMarkupService } from '../../services/regla-markup.service';
import { ReglaMarkup } from '../../models/regla-markup.model';
import { ToastService } from '../../../../shared/services/toast.service';
import { ConfirmService } from '../../../../shared/services/confirm.service';

const reglas: ReglaMarkup[] = [
  {
    idReglasMarkup: 1,
    cantidadMin: 1,
    cantidadMax: 5,
    markup: 3.5,
    aplicaDescuento: false,
    descuentoMinPct: null,
    descuentoMaxPct: null,
    estado: true,
  },
];

describe('GestionComercial', () => {
  let listar: ReturnType<typeof vi.fn>;
  let crear: ReturnType<typeof vi.fn>;
  let actualizar: ReturnType<typeof vi.fn>;
  let cambiarEstado: ReturnType<typeof vi.fn>;
  let toast: { success: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    listar = vi.fn(() => of(reglas));
    crear = vi.fn(() => of(reglas[0]));
    actualizar = vi.fn(() => of(reglas[0]));
    cambiarEstado = vi.fn(() => of(reglas[0]));
    toast = { success: vi.fn(), error: vi.fn() };

    TestBed.configureTestingModule({
      imports: [GestionComercial],
      providers: [
        {
          provide: ReglaMarkupService,
          useValue: { listar, crear, actualizar, cambiarEstado },
        },
        { provide: ToastService, useValue: toast },
        { provide: ConfirmService, useValue: { confirm: vi.fn(() => Promise.resolve(true)) } },
      ],
    });
  });

  it('carga y muestra las reglas comerciales', () => {
    const fixture = TestBed.createComponent(GestionComercial);
    fixture.detectChanges();

    expect(listar).toHaveBeenCalled();
    expect(fixture.componentInstance.reglas().length).toBe(1);
  });

  it('registra una regla válida sin descuento', () => {
    const fixture = TestBed.createComponent(GestionComercial);
    fixture.detectChanges();
    const component = fixture.componentInstance;

    component.nueva();
    component.form.patchValue({
      cantidadMin: 6,
      cantidadMax: 10,
      markup: 3,
      aplicaDescuento: false,
      estado: true,
    });
    component.guardar();

    expect(crear).toHaveBeenCalledWith({
      cantidadMin: 6,
      cantidadMax: 10,
      markup: 3,
      aplicaDescuento: false,
      descuentoMinPct: null,
      descuentoMaxPct: null,
      estado: true,
    });
  });

  it('registra el descuento cuando aplica', () => {
    const fixture = TestBed.createComponent(GestionComercial);
    fixture.detectChanges();
    const component = fixture.componentInstance;

    component.nueva();
    component.form.patchValue({
      cantidadMin: 11,
      cantidadMax: null,
      markup: 2.5,
      aplicaDescuento: true,
      descuentoMinPct: 3,
      descuentoMaxPct: 5,
      estado: true,
    });
    component.guardar();

    expect(crear).toHaveBeenCalledWith({
      cantidadMin: 11,
      cantidadMax: null,
      markup: 2.5,
      aplicaDescuento: true,
      descuentoMinPct: 3,
      descuentoMaxPct: 5,
      estado: true,
    });
  });

  it('no guarda si la cantidad máxima es menor que la mínima', () => {
    const fixture = TestBed.createComponent(GestionComercial);
    fixture.detectChanges();
    const component = fixture.componentInstance;

    component.nueva();
    component.form.patchValue({ cantidadMin: 10, cantidadMax: 5 });
    component.guardar();

    expect(crear).not.toHaveBeenCalled();
    expect(toast.error).toHaveBeenCalled();
  });
});
