import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../../../core/config/api.config';
import { ReglaMarkup, ReglaMarkupPayload } from '../models/regla-markup.model';

@Injectable({ providedIn: 'root' })
export class ReglaMarkupService {
  private readonly http = inject(HttpClient);
  private readonly apiBase = inject(API_BASE_URL);
  private readonly apiUrl = `${this.apiBase}/api/reglas-markup`;

  listar(): Observable<ReglaMarkup[]> {
    return this.http.get<ReglaMarkup[]>(this.apiUrl);
  }

  crear(regla: ReglaMarkupPayload): Observable<ReglaMarkup> {
    return this.http.post<ReglaMarkup>(this.apiUrl, regla);
  }

  actualizar(id: number, regla: ReglaMarkupPayload): Observable<ReglaMarkup> {
    return this.http.put<ReglaMarkup>(`${this.apiUrl}/${id}`, regla);
  }

  cambiarEstado(id: number, activo: boolean): Observable<ReglaMarkup> {
    const params = new HttpParams().set('activo', activo.toString());
    return this.http.patch<ReglaMarkup>(`${this.apiUrl}/${id}/estado`, {}, { params });
  }
}
