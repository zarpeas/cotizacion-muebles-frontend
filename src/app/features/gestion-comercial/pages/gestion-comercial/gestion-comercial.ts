import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ReglaMarkupService } from '../../services/regla-markup.service';
import { ReglaMarkup, ReglaMarkupPayload } from '../../models/regla-markup.model';
import { ToastService } from '../../../../shared/services/toast.service';
import { ConfirmService } from '../../../../shared/services/confirm.service';
import { mensajeError } from '../../../../shared/utils/error.utils';

@Component({
  selector: 'app-gestion-comercial',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './gestion-comercial.html',
  styleUrls: ['./gestion-comercial.css'],
})
export class GestionComercial implements OnInit {
  private fb = inject(FormBuilder);
  private reglaService = inject(ReglaMarkupService);
  private toast = inject(ToastService);
  private confirm = inject(ConfirmService);

  reglas = signal<ReglaMarkup[]>([]);
  cargando = signal(true);
  guardando = signal(false);
  mostrarForm = signal(false);
  editandoId = signal<number | null>(null);

  form = this.fb.group({
    cantidadMin: [1, [Validators.required, Validators.min(1)]],
    cantidadMax: [null as number | null, [Validators.min(1)]],
    markup: [3.5, [Validators.required, Validators.min(1), Validators.max(10)]],
    aplicaDescuento: [false],
    descuentoMinPct: [0, [Validators.min(0), Validators.max(100)]],
    descuentoMaxPct: [0, [Validators.min(0), Validators.max(100)]],
    estado: [true],
  });

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    this.reglaService.listar().subscribe({
      next: (data) => {
        this.reglas.set(data);
        this.cargando.set(false);
      },
      error: (err: unknown) => {
        this.cargando.set(false);
        this.toast.error(mensajeError(err, 'No se pudieron cargar las reglas comerciales'));
      },
    });
  }

  nueva(): void {
    this.editandoId.set(null);
    this.form.reset({
      cantidadMin: 1,
      cantidadMax: null,
      markup: 3.5,
      aplicaDescuento: false,
      descuentoMinPct: 0,
      descuentoMaxPct: 0,
      estado: true,
    });
    this.mostrarForm.set(true);
  }

  editar(regla: ReglaMarkup): void {
    if (!regla.idReglasMarkup) return;
    this.editandoId.set(regla.idReglasMarkup);
    this.form.reset({
      cantidadMin: regla.cantidadMin,
      cantidadMax: regla.cantidadMax,
      markup: regla.markup,
      aplicaDescuento: regla.aplicaDescuento,
      descuentoMinPct: regla.descuentoMinPct ?? 0,
      descuentoMaxPct: regla.descuentoMaxPct ?? 0,
      estado: regla.estado,
    });
    this.mostrarForm.set(true);
  }

  cancelar(): void {
    this.mostrarForm.set(false);
    this.editandoId.set(null);
  }

  guardar(): void {
    if (this.guardando()) return;

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const raw = this.form.getRawValue();
    const cantidadMin = raw.cantidadMin ?? 1;
    const cantidadMax = raw.cantidadMax ?? null;

    if (cantidadMax != null && cantidadMax < cantidadMin) {
      this.toast.error('La cantidad máxima no puede ser menor que la mínima');
      return;
    }

    const aplicaDescuento = !!raw.aplicaDescuento;
    const descuentoMinPct = raw.descuentoMinPct ?? 0;
    const descuentoMaxPct = raw.descuentoMaxPct ?? 0;
    if (aplicaDescuento && descuentoMinPct > descuentoMaxPct) {
      this.toast.error('El descuento mínimo no puede superar al máximo');
      return;
    }

    const payload: ReglaMarkupPayload = {
      cantidadMin,
      cantidadMax,
      markup: raw.markup ?? 0,
      aplicaDescuento,
      descuentoMinPct: aplicaDescuento ? descuentoMinPct : null,
      descuentoMaxPct: aplicaDescuento ? descuentoMaxPct : null,
      estado: raw.estado ?? true,
    };

    this.guardando.set(true);
    const id = this.editandoId();
    const request$ = id
      ? this.reglaService.actualizar(id, payload)
      : this.reglaService.crear(payload);

    request$.subscribe({
      next: () => {
        this.toast.success(id ? 'Regla actualizada' : 'Regla registrada');
        this.guardando.set(false);
        this.cancelar();
        this.cargar();
      },
      error: (err: unknown) => {
        this.guardando.set(false);
        this.toast.error(mensajeError(err, 'Error al guardar la regla'));
      },
    });
  }

  async toggleEstado(regla: ReglaMarkup): Promise<void> {
    if (!regla.idReglasMarkup) return;

    const activar = !regla.estado;
    const ok = await this.confirm.confirm({
      title: activar ? 'Habilitar regla' : 'Deshabilitar regla',
      message: activar
        ? `La regla de ${this.rango(regla)} volverá a usarse en nuevas cotizaciones.`
        : `La regla de ${this.rango(regla)} dejará de usarse en nuevas cotizaciones.`,
      confirmText: activar ? 'Habilitar' : 'Deshabilitar',
      danger: !activar,
    });
    if (!ok) return;

    this.reglaService.cambiarEstado(regla.idReglasMarkup, activar).subscribe({
      next: () => {
        this.toast.success(activar ? 'Regla habilitada' : 'Regla deshabilitada');
        this.cargar();
      },
      error: (err: unknown) => this.toast.error(mensajeError(err, 'No se pudo cambiar el estado')),
    });
  }

  rango(regla: ReglaMarkup): string {
    return regla.cantidadMax == null
      ? `${regla.cantidadMin} o más`
      : `${regla.cantidadMin} a ${regla.cantidadMax}`;
  }

  descuento(regla: ReglaMarkup): string {
    if (!regla.aplicaDescuento) return 'No aplica';
    return `${regla.descuentoMinPct ?? 0}% a ${regla.descuentoMaxPct ?? 0}%`;
  }
}
