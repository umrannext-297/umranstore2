import { handleAdminProducts, type RequestMeta } from '../../server/handlers.js';

function getMeta(request: Request): RequestMeta {
  return {
    ip: request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || request.headers.get('x-real-ip'),
    origin: request.headers.get('origin'),
    host: request.headers.get('host'),
  };
}

export async function GET(request: Request) {
  const result = await handleAdminProducts('GET', null, request.headers.get('authorization'), getMeta(request));
  return Response.json(result.body, { status: result.status });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const result = await handleAdminProducts('POST', body, request.headers.get('authorization'), getMeta(request));
  return Response.json(result.body, { status: result.status });
}

export async function PATCH(request: Request) {
  const body = await request.json().catch(() => null);
  const result = await handleAdminProducts('PATCH', body, request.headers.get('authorization'), getMeta(request));
  return Response.json(result.body, { status: result.status });
}

export async function DELETE(request: Request) {
  const body = await request.json().catch(() => null);
  const result = await handleAdminProducts('DELETE', body, request.headers.get('authorization'), getMeta(request));
  return Response.json(result.body, { status: result.status });
}
