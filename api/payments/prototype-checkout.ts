import { handleCheckout } from '../../server/handlers.js';

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const result = await handleCheckout(body, request.headers.get('authorization'));
  return Response.json(result.body, { status: result.status });
}
