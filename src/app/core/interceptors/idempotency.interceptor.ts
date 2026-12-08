import { HttpContext, HttpContextToken, HttpInterceptorFn } from '@angular/common/http';

const IDEMPOTENCY_KEY = new HttpContextToken<string | null>(() => null);

export function withIdempotencyKey(key: string, context = new HttpContext()): HttpContext {
  return context.set(IDEMPOTENCY_KEY, key);
}

export const idempotencyInterceptor: HttpInterceptorFn = (req, next) => {
  const key = req.context.get(IDEMPOTENCY_KEY);
  return next(key ? req.clone({ setHeaders: { 'Idempotency-Key': key } }) : req);
};
