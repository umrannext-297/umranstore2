import { handleCheckout, type RequestMeta } from '../../server/handlers.js';

function getMeta(request: Request): RequestMeta {
  return {
    ip: request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || request.headers.get('x-real-ip'),
    origin: request.headers.get('origin'),
    host: request.headers.get('host'),
  };
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const result = await handleCheckout(body, request.headers.get('authorization'), getMeta(request));
  return Response.json(result.body, { status: result.status });
}
