/** Regla comercial autorizada: markup y descuento por tramo de cantidad. */
export interface ReglaMarkup {
  idReglasMarkup?: number;
  cantidadMin: number;
  /** null = sin límite superior. */
  cantidadMax: number | null;
  markup: number;
  aplicaDescuento: boolean;
  descuentoMinPct: number | null;
  descuentoMaxPct: number | null;
  estado: boolean;
}

export type ReglaMarkupPayload = Omit<ReglaMarkup, 'idReglasMarkup'>;
