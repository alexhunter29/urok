import { avatarBucket, database } from '@/lib/server';
import { Data } from '@/lib/model';

const jsonHeaders = { 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' };
const keyPattern = /^student-avatars\/([a-f0-9]{64})\/([0-9a-f-]{36})\.jpg$/;
const maxEncodedLength = 260_000;

async function ownerHash(owner: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(owner));
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
}

function isSameOrigin(req: Request) {
  return req.headers.get('origin') === new URL(req.url).origin;
}

function jsonError(message: string, status: number) {
  return Response.json({ error: message }, { status, headers: jsonHeaders });
}

async function workspace(owner: string) {
  const row = await database().prepare('SELECT data FROM workspaces WHERE owner=?').bind(owner).first<{ data: string }>();
  return row ? JSON.parse(row.data) as Data : null;
}

export async function GET(req: Request) {
  const owner = req.headers.get('oai-authenticated-user-id');
  if (!owner) return jsonError('Войдите в аккаунт', 401);
  try {
    const key = new URL(req.url).searchParams.get('key') || '';
    const match = keyPattern.exec(key);
    if (!match || match[1] !== await ownerHash(owner)) return jsonError('Фотография не найдена', 404);
    const data = await workspace(owner);
    if (!data?.students?.some(student => student.avatar === key)) return jsonError('Фотография не найдена', 404);
    const object = await avatarBucket().get(key);
    if (!object) return jsonError('Фотография не найдена', 404);
    return new Response(object.body, { headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'private, max-age=3600', 'X-Content-Type-Options': 'nosniff', 'ETag': object.httpEtag } });
  } catch {
    return jsonError('Не удалось загрузить фотографию', 503);
  }
}

export async function POST(req: Request) {
  const owner = req.headers.get('oai-authenticated-user-id');
  if (!owner) return jsonError('Войдите в аккаунт', 401);
  if (!isSameOrigin(req)) return jsonError('Запрос недоступен', 403);
  try {
    const contentLength = Number(req.headers.get('content-length'));
    if (Number.isFinite(contentLength) && contentLength > 300_000) return jsonError('Размер запроса слишком большой', 413);
    const body = await req.json() as { studentId?: unknown; image?: unknown };
    if (typeof body.studentId !== 'string' || body.studentId.length < 1 || body.studentId.length > 100 || typeof body.image !== 'string' || body.image.length > maxEncodedLength) return jsonError('Выберите фотографию размером до 180 КБ', 400);
    const encoded = body.image.match(/^data:image\/jpeg;base64,([A-Za-z0-9+/]+={0,2})$/)?.[1];
    if (!encoded) return jsonError('Поддерживаются изображения JPEG', 400);
    const binary = atob(encoded);
    if (!binary.length || binary.length > 180 * 1024) return jsonError('Фотография должна быть не больше 180 КБ', 400);
    const bytes = Uint8Array.from(binary, char => char.charCodeAt(0));
    if (bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[bytes.length - 2] !== 0xff || bytes[bytes.length - 1] !== 0xd9) return jsonError('Файл не является корректным JPEG', 400);
    const key = `student-avatars/${await ownerHash(owner)}/${crypto.randomUUID()}.jpg`;
    await avatarBucket().put(key, bytes, { httpMetadata: { contentType: 'image/jpeg', cacheControl: 'private, max-age=3600' } });
    return Response.json({ key }, { headers: jsonHeaders });
  } catch {
    return jsonError('Не удалось сохранить фотографию. Попробуйте ещё раз.', 503);
  }
}

export async function DELETE(req: Request) {
  const owner = req.headers.get('oai-authenticated-user-id');
  if (!owner) return jsonError('Войдите в аккаунт', 401);
  if (!isSameOrigin(req)) return jsonError('Запрос недоступен', 403);
  try {
    const body = await req.json() as { key?: unknown };
    if (typeof body.key !== 'string') return jsonError('Фотография не найдена', 404);
    const match = keyPattern.exec(body.key);
    if (!match || match[1] !== await ownerHash(owner)) return jsonError('Фотография не найдена', 404);
    const data = await workspace(owner);
    if (data?.students?.some(student => student.avatar === body.key)) return jsonError('Сначала сохраните удаление фотографии в профиле ученика', 409);
    await avatarBucket().delete(body.key);
    return Response.json({ ok: true }, { headers: jsonHeaders });
  } catch {
    return jsonError('Не удалось удалить фотографию', 503);
  }
}
