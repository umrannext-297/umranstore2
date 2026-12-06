import {
  handleAdminListOrders,
  handleAdminUpdateOrderStatus,
} from '../../server/handlers.js';

export async function GET(request: Request) {
  const result = await handleAdminListOrders(request.headers.get('authorization'));
  return Response.json(result.body, { status: result.status });
}

export async function PATCH(request: Request) {
  const body = await request.json().catch(() => null);
  const result = await handleAdminUpdateOrderStatus(
    body,
    request.headers.get('authorization')
  );
  return Response.json(result.body, { status: result.status });
}
