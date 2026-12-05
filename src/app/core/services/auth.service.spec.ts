import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from './auth.service';
import { credentialsInterceptor } from '../interceptors/credentials.interceptor';

describe('Session integration', () => {
  let controller: HttpTestingController;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([credentialsInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    controller = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    controller.verify();
    sessionStorage.clear();
  });

  it('sends the session cookie on API requests', () => {
    const http = TestBed.inject(HttpClient);

    http.get('/api/cotizacion/listar').subscribe();

    const request = controller.expectOne('/api/cotizacion/listar');
    expect(request.request.withCredentials).toBe(true);
    request.flush({ content: [] });
  });

  it('cierra la sesión en el cliente sin llamar al backend', () => {
    sessionStorage.setItem(
      'cotizacion_user',
      JSON.stringify({
        user: {
          idUsuario: 1,
          nombres: 'Ana',
          apellidos: 'Pérez',
          username: 'aperez',
          rol: 'ADMIN',
        },
        expiresAt: Date.now() + 60_000,
      }),
    );
    const auth = TestBed.inject(AuthService);
    expect(auth.isLoggedIn()).toBe(true);

    auth.logout();

    expect(auth.isLoggedIn()).toBe(false);
    expect(sessionStorage.getItem('cotizacion_user')).toBeNull();
    controller.expectNone('/api/auth/logout');
  });
});
