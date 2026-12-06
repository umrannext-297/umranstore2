import { handleNewsletterSubscribe } from '../server/handlers.js';

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const result = await handleNewsletterSubscribe(body);
  return Response.json(result.body, { status: result.status });
}
