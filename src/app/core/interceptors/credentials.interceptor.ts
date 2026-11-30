import { HttpInterceptorFn } from '@angular/common/http';

/**
 * Sends the session cookie on every API request so the backend can derive the
 * authenticated user instead of trusting browser-supplied identity.
 */
export const credentialsInterceptor: HttpInterceptorFn = (request, next) => {
  if (request.url.includes('/api/')) {
    return next(request.clone({ withCredentials: true }));
  }
  return next(request);
};
