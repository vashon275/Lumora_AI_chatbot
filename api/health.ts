import { getHealthStatus } from '../src/server/chatService.js';

export async function GET(): Promise<Response> {
  return Response.json(getHealthStatus());
}
