import { handleQuote } from '../../server/handlers.js';

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const result = handleQuote(body);
  return Response.json(result.body, { status: result.status });
}
