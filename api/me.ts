import { isAdminUid, verifyRequestAuth } from '../src/server/auth.js';

export async function GET(request: Request): Promise<Response> {
  const authResult = await verifyRequestAuth(
    request.headers.get('authorization')
  );
  if (!authResult.ok) {
    return Response.json(
      { error: authResult.error },
      { status: authResult.status }
    );
  }

  return Response.json(
    {
      uid: authResult.uid,
      isAdmin: isAdminUid(authResult.uid),
    },
    {
      headers: {
        'Cache-Control': 'no-store',
      },
    }
  );
}
