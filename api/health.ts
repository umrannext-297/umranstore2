import { handleHealth } from '../server/handlers';

export async function GET() {
  const result = handleHealth();
  return Response.json(result.body, { status: result.status });
}
