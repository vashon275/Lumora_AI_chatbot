import { verifyRequestAuth } from '../src/server/auth.js';
import { handleChatRequest } from '../src/server/chatService.js';

function getClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  return request.headers.get('x-real-ip')?.trim() || 'unknown';
}

export async function POST(request: Request): Promise<Response> {
  const authResult = await verifyRequestAuth(
    request.headers.get('authorization')
  );
  if (!authResult.ok) {
    return Response.json(
      { error: authResult.error },
      { status: authResult.status }
    );
  }

  let rawBody: unknown = undefined;
  try {
    rawBody = await request.json();
  } catch {
    return Response.json(
      { error: 'Invalid JSON request body.' },
      { status: 400 }
    );
  }

  const result = await handleChatRequest(rawBody, {
    uid: authResult.uid,
    clientIp: getClientIp(request),
  });

  return Response.json(result.body, {
    status: result.status,
    headers: result.headers,
  });
}
