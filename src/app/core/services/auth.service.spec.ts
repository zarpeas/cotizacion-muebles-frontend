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

  it('primes the CSRF cookie with credentials before login', () => {
    const auth = TestBed.inject(AuthService);

    auth.prepararCsrf().subscribe();

    const request = controller.expectOne('/api/auth/csrf');
    expect(request.request.method).toBe('GET');
    expect(request.request.withCredentials).toBe(true);
    request.flush({ headerName: 'X-XSRF-TOKEN', token: 'test-token' });
  });

  it('invalidates the server session on logout', () => {
    const auth = TestBed.inject(AuthService);

    auth.logout();

    const request = controller.expectOne('/api/auth/logout');
    expect(request.request.method).toBe('POST');
    expect(request.request.withCredentials).toBe(true);
    request.flush(null, { status: 204, statusText: 'No Content' });
    expect(auth.isLoggedIn()).toBe(false);
  });
});
