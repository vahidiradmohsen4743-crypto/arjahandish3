// Cloudflare Pages Functions API for the Arja Andish 3 website.
// Photos, clips and exam files are stored as GitHub release assets (public repo).
// The lists (metadata) are stored as JSON on the `storage-data` branch of the repo.

interface Env {
  GITHUB_TOKEN: string;
  GITHUB_REPO: string;
  STORAGE_BRANCH: string;
  JWT_SECRET?: string;
  ALLOWED_ORIGINS?: string;
}

interface Ctx {
  request: Request;
  env: Env;
}

interface GitHubRelease {
  id: number;
  upload_url: string;
}

interface MediaRecord {
  id: string;
  kind: 'image' | 'video';
  caption: string;
  date: string;
  name: string;
  size: number;
  mime: string;
  assetName: string;
  assetId: number;
}

interface ExamRecord {
  id: string;
  title: string;
  subjectId: string;
  classId: string;
  kind: 'sample' | 'exam';
  term: 'term1' | 'term2';
  note: string;
  uploaderId: string;
  uploaderName: string;
  date: string;
  fileName: string;
  size: number;
  mime: string;
  assetName: string;
  assetId: number;
}

interface ArticleRecord {
  id: string;
  title: string;
  category: string;
  excerpt: string;
  content: string;
  authorId: string;
  authorName: string;
  date: string;
  imageName: string;
  size: number;
  mime: string;
  assetName: string;
  assetId: number;
}

const RELEASE_TAG = 'storage-v1';
const RELEASE_NAME = 'Arja Andish storage files';
const STORAGE_PREFIX = 'storage';

const IMAGE_MIMES: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};
const VIDEO_MIMES: Record<string, string> = {
  mp4: 'video/mp4',
  webm: 'video/webm',
};
const DOC_MIMES: Record<string, string> = {
  pdf: 'application/pdf',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
};

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const MAX_VIDEO_BYTES = 30 * 1024 * 1024;
const MAX_EXAM_BYTES = 25 * 1024 * 1024;
const MAX_ARTICLE_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_ARTICLE_CONTENT = 50000;

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function errorJson(code: string, status: number): Response {
  return json({ ok: false, error: code }, status);
}

function cleanText(value: unknown, max: number): string {
  return String(value ?? '')
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .trim()
    .slice(0, max);
}

function fileExtension(name: string): string {
  const parts = name.split('.');
  return parts.length > 1 ? (parts.pop() as string).toLowerCase() : '';
}

function makeId(prefix: string): string {
  const random = crypto.getRandomValues(new Uint8Array(4));
  const token = Array.from(random, (byte) => byte.toString(36).padStart(2, '0')).join('');
  return `${prefix}-${Date.now().toString(36)}-${token}`;
}

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

function utf8ToBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

function base64ToUtf8(value: string): string {
  const binary = atob(value.replace(/\s+/g, ''));
  const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

async function gh(
  env: Env,
  path: string,
  init: RequestInit = {},
): Promise<Response> {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${env.GITHUB_TOKEN}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'arja-andish-3-site',
    ...(init.headers as Record<string, string> | undefined),
  };
  if (init.body) headers['Content-Type'] = 'application/json';
  return fetch(`https://api.github.com/repos/${env.GITHUB_REPO}${path}`, {
    ...init,
    headers,
  });
}

async function readIndex<T>(env: Env, type: 'media' | 'exams' | 'articles'): Promise<T[]> {
  const res = await gh(
    env,
    `/contents/${STORAGE_PREFIX}/${type}/index.json?ref=${encodeURIComponent(env.STORAGE_BRANCH)}`,
  );
  if (res.status === 404) return [];
  if (!res.ok) throw new Error(`index-read-${res.status}`);
  const data = (await res.json()) as { content?: string };
  if (!data.content) return [];
  const parsed = JSON.parse(base64ToUtf8(data.content)) as unknown;
  return Array.isArray(parsed) ? (parsed as T[]) : [];
}

async function writeIndex<T>(
  env: Env,
  type: 'media' | 'exams' | 'articles',
  items: T[],
  message: string,
): Promise<void> {
  const path = `${STORAGE_PREFIX}/${type}/index.json`;
  const contentBase64 = utf8ToBase64(JSON.stringify(items, null, 2));

  for (let attempt = 0; attempt < 4; attempt += 1) {
    const refRes = await gh(
      env,
      `/git/ref/heads/${encodeURIComponent(env.STORAGE_BRANCH)}`,
    );
    if (!refRes.ok) throw new Error('branch-read-failed');
    const ref = (await refRes.json()) as { object: { sha: string } };
    const commitSha = ref.object.sha;

    const commitRes = await gh(env, `/git/commits/${commitSha}`);
    if (!commitRes.ok) throw new Error('commit-read-failed');
    const baseTree = ((await commitRes.json()) as { tree: { sha: string } })
      .tree.sha;

    const blobRes = await gh(env, '/git/blobs', {
      method: 'POST',
      body: JSON.stringify({ content: contentBase64, encoding: 'base64' }),
    });
    if (!blobRes.ok) throw new Error('blob-create-failed');
    const blobSha = ((await blobRes.json()) as { sha: string }).sha;

    const treeRes = await gh(env, '/git/trees', {
      method: 'POST',
      body: JSON.stringify({
        base_tree: baseTree,
        tree: [{ path, mode: '100644', type: 'blob', sha: blobSha }],
      }),
    });
    if (!treeRes.ok) throw new Error('tree-create-failed');
    const newTree = ((await treeRes.json()) as { sha: string }).sha;

    const newCommitRes = await gh(env, '/git/commits', {
      method: 'POST',
      body: JSON.stringify({ message, tree: newTree, parents: [commitSha] }),
    });
    if (!newCommitRes.ok) throw new Error('commit-create-failed');
    const newCommit = ((await newCommitRes.json()) as { sha: string }).sha;

    const patchRes = await gh(
      env,
      `/git/refs/heads/${encodeURIComponent(env.STORAGE_BRANCH)}`,
      { method: 'PATCH', body: JSON.stringify({ sha: newCommit, force: false }) },
    );
    if (patchRes.ok) return;
    if (patchRes.status !== 422) throw new Error('branch-update-failed');
  }
  throw new Error('branch-conflict');
}

async function getRelease(env: Env): Promise<GitHubRelease> {
  let res = await gh(env, `/releases/tags/${RELEASE_TAG}`);
  if (res.status === 404) {
    const created = await gh(env, '/releases', {
      method: 'POST',
      body: JSON.stringify({
        tag_name: RELEASE_TAG,
        name: RELEASE_NAME,
        body: 'Photos, clips and exam files uploaded from the school website',
        draft: false,
        prerelease: false,
      }),
    });
    if (created.ok) return (await created.json()) as GitHubRelease;
    if (created.status !== 422) throw new Error('release-create-failed');
    res = await gh(env, `/releases/tags/${RELEASE_TAG}`);
  }
  if (!res.ok) throw new Error('release-read-failed');
  return (await res.json()) as GitHubRelease;
}

async function uploadAsset(
  env: Env,
  release: GitHubRelease,
  assetName: string,
  mime: string,
  bytes: Uint8Array,
): Promise<{ id: number }> {
  const base = release.upload_url.replace(/\{.*\}$/, '');
  const res = await fetch(`${base}?name=${encodeURIComponent(assetName)}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.GITHUB_TOKEN}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': mime,
      'User-Agent': 'arja-andish-3-site',
    },
    body: bytes,
  });
  if (!res.ok) throw new Error(`asset-upload-${res.status}`);
  return (await res.json()) as { id: number };
}

async function deleteAsset(env: Env, assetId: number): Promise<void> {
  if (!assetId) return;
  try {
    await gh(env, `/releases/assets/${assetId}`, { method: 'DELETE' });
  } catch {
    // Leaving an unreferenced asset is harmless.
  }
}

async function readJsonFile(env: Env, fileName: string): Promise<unknown> {
  const res = await gh(
    env,
    `/contents/${STORAGE_PREFIX}/data/${encodeURIComponent(fileName)}?ref=${encodeURIComponent(env.STORAGE_BRANCH)}`,
  );
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`data-read-${res.status}`);
  const data = (await res.json()) as { content?: string };
  if (!data.content) return null;
  return JSON.parse(base64ToUtf8(data.content));
}

async function writeJsonFile(
  env: Env,
  fileName: string,
  value: unknown,
  message: string,
): Promise<void> {
  const path = `${STORAGE_PREFIX}/data/${fileName}`;
  const contentBase64 = utf8ToBase64(JSON.stringify(value));
  for (let attempt = 0; attempt < 4; attempt += 1) {
    let sha: string | undefined;
    const getRes = await gh(
      env,
      `/contents/${path}?ref=${encodeURIComponent(env.STORAGE_BRANCH)}`,
    );
    if (getRes.ok) {
      sha = ((await getRes.json()) as { sha?: string }).sha;
    } else if (getRes.status !== 404) {
      throw new Error('data-read-failed');
    }

    const body: Record<string, unknown> = {
      message,
      content: contentBase64,
      branch: env.STORAGE_BRANCH,
    };
    if (sha) body.sha = sha;

    const putRes = await gh(env, `/contents/${path}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    });
    if (putRes.ok) return;
    if (putRes.status !== 409 && putRes.status !== 422) {
      throw new Error(`data-write-${putRes.status}`);
    }
  }
  throw new Error('data-conflict');
}

async function handleGetData(env: Env): Promise<Response> {
  const data = await readJsonFile(env, 'school.json');
  return json(data ?? null);
}

async function handleSaveData(request: Request, env: Env): Promise<Response> {
  const payload = await request.json().catch(() => null);
  if (!payload || typeof payload !== 'object') return errorJson('bad-data', 400);
  await writeJsonFile(env, 'school.json', payload, 'Update school data');
  return json({ ok: true });
}

async function getSessionUser(request: Request, env: Env): Promise<AuthUser | null> {
  const token = getCookie(request, AUTH_COOKIE);
  if (!token) return null;
  const payload = await verifyJwt(env, token);
  if (!payload) return null;
  return {
    id: String(payload.sub ?? ''),
    username: String(payload.username ?? ''),
    role: String(payload.role ?? ''),
    name: String(payload.name ?? ''),
    title: String(payload.title ?? ''),
    profileId: payload.profileId ? String(payload.profileId) : undefined,
  };
}

/** Admin-only: all usernames and passwords, decrypted for the admin panel. */
async function handleGetAccounts(request: Request, env: Env): Promise<Response> {
  const user = await getSessionUser(request, env);
  if (!user) return errorJson('unauthorized', 401);
  if (user.role !== 'admin') return errorJson('forbidden', 403);
  const accounts = await readAccounts(env);
  const list = [];
  for (const account of accounts) {
    list.push({
      ...publicUser(account),
      password: await revealPassword(env, account.passwordSealed),
    });
  }
  return json(list);
}

async function handleSaveAccounts(request: Request, env: Env): Promise<Response> {
  const user = await getSessionUser(request, env);
  if (!user) return errorJson('unauthorized', 401);
  if (user.role !== 'admin') return errorJson('forbidden', 403);
  const payload = await request.json().catch(() => null);
  if (!Array.isArray(payload)) return errorJson('bad-accounts', 400);
  await writeJsonFile(env, 'accounts.json', payload, 'Update accounts');
  return json({ ok: true });
}

/** Any signed-in user changes their own password after confirming the current one. */
async function handleAuthChangePassword(request: Request, env: Env): Promise<Response> {
  const user = await getSessionUser(request, env);
  if (!user) return errorJson('unauthorized', 401);
  const payload = (await request.json().catch(() => null)) as
    | { currentPassword?: string; newPassword?: string }
    | null;
  const currentPassword = String(payload?.currentPassword ?? '');
  const newPassword = String(payload?.newPassword ?? '');
  if (!currentPassword) return errorJson('bad-credentials', 400);
  if (newPassword.length < 6) return errorJson('bad-password', 400);

  const accounts = await readAccounts(env);
  const account = accounts.find(
    (item) => item.username.toLowerCase() === user.username.toLowerCase(),
  );
  if (!account) return errorJson('unauthorized', 401);
  const ok = await verifyPassword(currentPassword, account);
  if (!ok) return errorJson('wrong-password', 401);

  const hashed = await hashPassword(newPassword);
  account.passwordHash = hashed.hash;
  account.salt = hashed.salt;
  account.iterations = hashed.iterations;
  account.passwordSealed = await sealPassword(env, newPassword);
  await saveAccounts(env, accounts);
  return json({ ok: true });
}

/** Admin-only: set a new password for any account. */
async function handleAdminSetPassword(request: Request, env: Env): Promise<Response> {
  const user = await getSessionUser(request, env);
  if (!user) return errorJson('unauthorized', 401);
  if (user.role !== 'admin') return errorJson('forbidden', 403);
  const payload = (await request.json().catch(() => null)) as
    | { username?: string; password?: string }
    | null;
  const username = String(payload?.username ?? '').trim().toLowerCase();
  const password = String(payload?.password ?? '');
  if (!username) return errorJson('bad-username', 400);
  if (password.length < 6) return errorJson('bad-password', 400);

  const accounts = await readAccounts(env);
  const account = accounts.find((item) => item.username.toLowerCase() === username);
  if (!account) return errorJson('not-found', 404);
  const hashed = await hashPassword(password);
  account.passwordHash = hashed.hash;
  account.salt = hashed.salt;
  account.iterations = hashed.iterations;
  account.passwordSealed = await sealPassword(env, password);
  await saveAccounts(env, accounts);
  return json({ ok: true });
}

async function handleGetLoginLog(env: Env): Promise<Response> {
  const data = await readJsonFile(env, 'loginlog.json');
  return json(Array.isArray(data) ? data : []);
}

async function handleAppendLoginLog(request: Request, env: Env): Promise<Response> {
  const payload = await request.json().catch(() => null);
  const entry =
    payload && typeof payload === 'object' && !Array.isArray(payload)
      ? payload
      : null;
  if (!entry) return errorJson('bad-entry', 400);
  const current = await readJsonFile(env, 'loginlog.json');
  const list = Array.isArray(current) ? current : [];
  list.unshift(entry);
  const trimmed = list.slice(0, 500);
  await writeJsonFile(env, 'loginlog.json', trimmed, 'Append login log');
  return json({ ok: true });
}

/* ----------------------------- Server auth ----------------------------- */

const AUTH_COOKIE = 'arja_session';
const AUTH_MAX_AGE = 60 * 60 * 24 * 7;

interface AccountRecord {
  id: string;
  username: string;
  role: string;
  name: string;
  title: string;
  profileId?: string;
  passwordHash: string;
  salt: string;
  iterations: number;
  // Encrypted copy of the password so only an admin can view it.
  passwordSealed?: string;
}

const DEFAULT_PASSWORD = '12345678';

interface AuthUser {
  id: string;
  username: string;
  role: string;
  name: string;
  title: string;
  profileId?: string;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

function base64ToBytes(value: string): Uint8Array {
  const binary = atob(value.replace(/\s+/g, ''));
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

async function hashPassword(password: string, salt?: string): Promise<{ salt: string; hash: string; iterations: number }> {
  const iterations = 100000;
  const saltBytes = salt ? base64ToBytes(salt) : crypto.getRandomValues(new Uint8Array(16));
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: saltBytes, iterations, hash: 'SHA-256' },
    keyMaterial,
    256,
  );
  return { salt: bytesToBase64(saltBytes), hash: bytesToBase64(new Uint8Array(bits)), iterations };
}

async function verifyPassword(password: string, account: AccountRecord): Promise<boolean> {
  const { hash } = await hashPassword(password, account.salt);
  // constant-time-ish compare
  if (hash.length !== account.passwordHash.length) return false;
  let result = 0;
  for (let i = 0; i < hash.length; i += 1) {
    result |= hash.charCodeAt(i) ^ account.passwordHash.charCodeAt(i);
  }
  return result === 0 && account.iterations === 100000;
}

function getJwtSecret(env: Env): string {
  return env.JWT_SECRET || env.GITHUB_TOKEN;
}

async function getSealKey(env: Env): Promise<CryptoKey> {
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(`arja-password-seal|${getJwtSecret(env)}`),
  );
  return crypto.subtle.importKey('raw', digest, { name: 'AES-GCM' }, false, [
    'encrypt',
    'decrypt',
  ]);
}

async function sealPassword(env: Env, plain: string): Promise<string> {
  const key = await getSealKey(env);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = new Uint8Array(
    await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(plain)),
  );
  const combined = new Uint8Array(iv.length + encrypted.length);
  combined.set(iv);
  combined.set(encrypted, iv.length);
  return bytesToBase64(combined);
}

async function revealPassword(env: Env, sealed: string | undefined): Promise<string | null> {
  if (!sealed) return null;
  try {
    const bytes = base64ToBytes(sealed);
    const key = await getSealKey(env);
    const plain = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: bytes.slice(0, 12) },
      key,
      bytes.slice(12),
    );
    return new TextDecoder().decode(plain);
  } catch {
    return null;
  }
}

function base64UrlEncode(input: string | Uint8Array): string {
  const bytes = typeof input === 'string' ? new TextEncoder().encode(input) : input;
  return bytesToBase64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

async function signJwt(env: Env, payload: Record<string, unknown>): Promise<string> {
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = base64UrlEncode(JSON.stringify(payload));
  const data = `${header}.${body}`;
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(getJwtSecret(env)),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const signature = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(data));
  return `${data}.${base64UrlEncode(new Uint8Array(signature))}`;
}

async function verifyJwt(env: Env, token: string): Promise<Record<string, unknown> | null> {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, body, signature] = parts;
  const data = `${header}.${body}`;
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(getJwtSecret(env)),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['verify'],
  );
  let sigBytes: Uint8Array;
  try {
    sigBytes = base64ToBytes(signature.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((signature.length + 3) % 4));
  } catch {
    return null;
  }
  const ok = await crypto.subtle.verify(
    'HMAC',
    key,
    sigBytes,
    new TextEncoder().encode(data),
  );
  if (!ok) return null;
  try {
    const payload = JSON.parse(
      new TextDecoder().decode(base64ToBytes(body.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((body.length + 3) % 4))),
    ) as Record<string, unknown>;
    if (typeof payload.exp === 'number' && Date.now() / 1000 > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

function getCookie(request: Request, name: string): string | null {
  const header = request.headers.get('cookie');
  if (!header) return null;
  for (const part of header.split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key === name) return rest.join('=');
  }
  return null;
}

function setAuthCookie(value: string | null): string {
  if (value === null) {
    return `${AUTH_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
  }
  return `${AUTH_COOKIE}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${AUTH_MAX_AGE}`;
}

function publicUser(account: AccountRecord): AuthUser {
  return {
    id: account.id,
    username: account.username,
    role: account.role,
    name: account.name,
    title: account.title,
    profileId: account.profileId,
  };
}

async function readAccounts(env: Env): Promise<AccountRecord[]> {
  const data = await readJsonFile(env, 'accounts.json');
  let accounts: AccountRecord[] = Array.isArray(data) ? (data as AccountRecord[]) : [];
  let changed = false;

  // Migrate legacy plaintext passwords to hashed + sealed form.
  for (const account of accounts) {
    const legacy = (account as unknown as { password?: string }).password;
    if (legacy && !account.passwordHash) {
      const hashed = await hashPassword(legacy);
      account.passwordHash = hashed.hash;
      account.salt = hashed.salt;
      account.iterations = hashed.iterations;
      account.passwordSealed = await sealPassword(env, legacy);
      delete (account as unknown as { password?: string }).password;
      changed = true;
    } else if (legacy && !account.passwordSealed) {
      account.passwordSealed = await sealPassword(env, legacy);
      delete (account as unknown as { password?: string }).password;
      changed = true;
    }
  }

  // Accounts created before the sealed copy existed: keep the known default password viewable.
  for (const account of accounts) {
    if (account.passwordSealed) continue;
    if (await verifyPassword(DEFAULT_PASSWORD, account)) {
      account.passwordSealed = await sealPassword(env, DEFAULT_PASSWORD);
      changed = true;
    }
  }

  const defaults = [
    { username: 'admin', password: DEFAULT_PASSWORD, role: 'admin', name: 'مدیر', title: 'مدیر' },
    { username: 'moallem', password: DEFAULT_PASSWORD, role: 'teacher', name: 'دکتر سارا رضایی', title: 'دبیر ریاضی و فیزیک', profileId: 't1' },
    { username: 'negar', password: DEFAULT_PASSWORD, role: 'student', name: 'نگار احمدی', title: 'دانش‌آموز پایه دهم تجربی', profileId: 's1' },
    { username: 'valed', password: DEFAULT_PASSWORD, role: 'parent', name: 'مریم احمدی', title: 'ولی دانش‌آموزان', profileId: 'p1' },
  ];
  for (const item of defaults) {
    if (accounts.some((acc) => acc.username.toLowerCase() === item.username.toLowerCase())) continue;
    const hashed = await hashPassword(item.password);
    accounts.push({
      id: `u-${item.role}-${item.username}`,
      username: item.username,
      role: item.role,
      name: item.name,
      title: item.title,
      profileId: item.profileId,
      passwordHash: hashed.hash,
      salt: hashed.salt,
      iterations: hashed.iterations,
      passwordSealed: await sealPassword(env, item.password),
    });
    changed = true;
  }

  if (changed) {
    await writeJsonFile(env, 'accounts.json', accounts, 'Update accounts');
  }
  return accounts;
}

async function saveAccounts(env: Env, accounts: AccountRecord[]): Promise<void> {
  await writeJsonFile(env, 'accounts.json', accounts, 'Update accounts');
}

async function handleAuthLogin(request: Request, env: Env): Promise<Response> {
  const payload = (await request.json().catch(() => null)) as
    | { username?: string; password?: string; role?: string }
    | null;
  const username = String(payload?.username ?? '').trim().toLowerCase();
  const password = String(payload?.password ?? '');
  const role = String(payload?.role ?? '').trim();
  if (!username || !password) return errorJson('bad-credentials', 400);

  const accounts = await readAccounts(env);
  const account = accounts.find((item) => item.username.toLowerCase() === username);
  if (!account) return errorJson('invalid-login', 401);
  if (role && account.role !== role) return errorJson('wrong-role', 401);
  const ok = await verifyPassword(password, account);
  if (!ok) return errorJson('invalid-login', 401);

  const user = publicUser(account);
  const token = await signJwt(env, {
    sub: user.id,
    username: user.username,
    role: user.role,
    name: user.name,
    title: user.title,
    profileId: user.profileId,
    exp: Math.floor(Date.now() / 1000) + AUTH_MAX_AGE,
  });

  // Append login log server-side.
  try {
    const ip = request.headers.get('cf-connecting-ip') || request.headers.get('x-forwarded-for') || '';
    const entry = {
      id: `l-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: user.name,
      username: user.username,
      role: user.role,
      ip: ip.split(',')[0].trim(),
      at: new Date().toISOString(),
    };
    const current = await readJsonFile(env, 'loginlog.json');
    const list = Array.isArray(current) ? current : [];
    list.unshift(entry);
    await writeJsonFile(env, 'loginlog.json', list.slice(0, 500), 'Append login log');
  } catch {
    // Ignore log errors.
  }

  const res = json({ ok: true, user });
  res.headers.append('Set-Cookie', setAuthCookie(token));
  return res;
}

async function handleAuthRegisterAdmin(request: Request, env: Env): Promise<Response> {
  const payload = (await request.json().catch(() => null)) as
    | { username?: string; password?: string; name?: string }
    | null;
  const username = String(payload?.username ?? '').trim().toLowerCase();
  const password = String(payload?.password ?? '');
  const name = String(payload?.name ?? '').trim() || 'مدیر';
  if (!username || username.length < 3) return errorJson('bad-username', 400);
  if (password.length < 6) return errorJson('bad-password', 400);

  const accounts = await readAccounts(env);
  if (accounts.some((item) => item.username.toLowerCase() === username)) {
    return errorJson('username-taken', 409);
  }
  const hashed = await hashPassword(password);
  const account: AccountRecord = {
    id: `u-${Date.now()}`,
    username,
    role: 'admin',
    name,
    title: 'مدیر',
    passwordHash: hashed.hash,
    salt: hashed.salt,
    iterations: hashed.iterations,
  };
  accounts.push(account);
  await saveAccounts(env, accounts);

  const user = publicUser(account);
  const token = await signJwt(env, {
    sub: user.id,
    username: user.username,
    role: user.role,
    name: user.name,
    title: user.title,
    profileId: user.profileId,
    exp: Math.floor(Date.now() / 1000) + AUTH_MAX_AGE,
  });
  const res = json({ ok: true, user }, 201);
  res.headers.append('Set-Cookie', setAuthCookie(token));
  return res;
}

async function handleAuthRegisterTeacher(request: Request, env: Env): Promise<Response> {
  const payload = (await request.json().catch(() => null)) as
    | { email?: string; password?: string; name?: string }
    | null;
  const email = String(payload?.email ?? '').trim().toLowerCase();
  const password = String(payload?.password ?? '');
  const name = String(payload?.name ?? '').trim() || email.split('@')[0] || 'دبیر';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return errorJson('bad-email', 400);
  if (password.length < 6) return errorJson('bad-password', 400);

  const accounts = await readAccounts(env);
  if (accounts.some((item) => item.username.toLowerCase() === email)) {
    return errorJson('email-taken', 409);
  }
  const hashed = await hashPassword(password);
  const account: AccountRecord = {
    id: `u-${Date.now()}`,
    username: email,
    role: 'teacher',
    name,
    title: 'دبیر',
    profileId: `t-${Date.now()}`,
    passwordHash: hashed.hash,
    salt: hashed.salt,
    iterations: hashed.iterations,
  };
  accounts.push(account);
  await saveAccounts(env, accounts);

  const user = publicUser(account);
  const token = await signJwt(env, {
    sub: user.id,
    username: user.username,
    role: user.role,
    name: user.name,
    title: user.title,
    profileId: user.profileId,
    exp: Math.floor(Date.now() / 1000) + AUTH_MAX_AGE,
  });
  const res = json({ ok: true, user }, 201);
  res.headers.append('Set-Cookie', setAuthCookie(token));
  return res;
}

async function handleAuthMe(request: Request, env: Env): Promise<Response> {
  const token = getCookie(request, AUTH_COOKIE);
  if (!token) return errorJson('unauthorized', 401);
  const payload = await verifyJwt(env, token);
  if (!payload) return errorJson('unauthorized', 401);
  return json({
    user: {
      id: String(payload.sub ?? ''),
      username: String(payload.username ?? ''),
      role: String(payload.role ?? ''),
      name: String(payload.name ?? ''),
      title: String(payload.title ?? ''),
      profileId: payload.profileId ? String(payload.profileId) : undefined,
    },
  });
}

async function handleAuthLogout(): Promise<Response> {
  const res = json({ ok: true });
  res.headers.append('Set-Cookie', setAuthCookie(null));
  return res;
}

function publicMedia(record: MediaRecord) {
  return {
    id: record.id,
    kind: record.kind,
    caption: record.caption,
    date: record.date,
    src: `/api/files/${record.assetName}?v=${record.assetId}`,
    name: record.name,
    size: record.size,
    mime: record.mime,
  };
}

function publicExam(record: ExamRecord) {
  return {
    id: record.id,
    title: record.title,
    subjectId: record.subjectId,
    classId: record.classId,
    kind: record.kind,
    term: record.term,
    note: record.note,
    uploaderId: record.uploaderId,
    uploaderName: record.uploaderName,
    date: record.date,
    src: `/api/files/${record.assetName}?v=${record.assetId}&download=1&name=${encodeURIComponent(record.fileName)}`,
    fileName: record.fileName,
    size: record.size,
    mime: record.mime,
  };
}

function publicArticle(record: ArticleRecord, full = false) {
  const base = {
    id: record.id,
    title: record.title,
    category: record.category,
    excerpt: record.excerpt,
    authorId: record.authorId,
    authorName: record.authorName,
    date: record.date,
    src: `/api/files/${record.assetName}?v=${record.assetId}`,
    imageName: record.imageName,
    size: record.size,
    mime: record.mime,
  };
  if (!full) return base;
  return { ...base, content: record.content, authorId: record.authorId };
}

async function handleLibrary(env: Env): Promise<Response> {
  const [media, exams] = await Promise.all([
    readIndex<MediaRecord>(env, 'media'),
    readIndex<ExamRecord>(env, 'exams'),
  ]);
  return json({ media: media.map(publicMedia), exams: exams.map(publicExam) });
}

async function handleUploadMedia(request: Request, env: Env): Promise<Response> {
  const form = await request.formData();
  const file = form.get('file');
  if (!(file instanceof File)) return errorJson('no-file', 400);

  const kind = cleanText(form.get('kind'), 10);
  if (kind !== 'image' && kind !== 'video') return errorJson('bad-kind', 400);

  const ext = fileExtension(file.name);
  const mime = kind === 'image' ? IMAGE_MIMES[ext] : VIDEO_MIMES[ext];
  if (!mime) {
    return errorJson(kind === 'image' ? 'bad-image-type' : 'bad-video-type', 400);
  }
  const limit = kind === 'image' ? MAX_IMAGE_BYTES : MAX_VIDEO_BYTES;
  if (file.size > limit) return errorJson('too-large', 413);
  if (file.size === 0) return errorJson('empty-file', 400);

  const id = makeId('m');
  const assetName = `media-${id}.${ext}`;
  const release = await getRelease(env);
  const bytes = new Uint8Array(await file.arrayBuffer());
  const asset = await uploadAsset(env, release, assetName, mime, bytes);

  const record: MediaRecord = {
    id,
    kind,
    caption: cleanText(form.get('caption'), 140),
    date: today(),
    name: cleanText(file.name, 120) || assetName,
    size: file.size,
    mime,
    assetName,
    assetId: asset.id,
  };

  try {
    const index = await readIndex<MediaRecord>(env, 'media');
    index.unshift(record);
    await writeIndex(env, 'media', index, `Add media ${id}`);
  } catch (error) {
    await deleteAsset(env, asset.id);
    throw error;
  }
  return json(publicMedia(record), 201);
}

async function handleUploadExam(request: Request, env: Env): Promise<Response> {
  const form = await request.formData();
  const file = form.get('file');
  if (!(file instanceof File)) return errorJson('no-file', 400);

  const title = cleanText(form.get('title'), 90);
  if (title.length < 3) return errorJson('bad-title', 400);

  const subjectId = cleanText(form.get('subjectId'), 40);
  if (!subjectId) return errorJson('bad-subject', 400);

  const classId = cleanText(form.get('classId'), 40) || 'all';
  const kind = cleanText(form.get('kind'), 10) === 'exam' ? 'exam' : 'sample';
  const term = cleanText(form.get('term'), 10) === 'term2' ? 'term2' : 'term1';
  const note = cleanText(form.get('note'), 160);
  const uploaderId = cleanText(form.get('uploaderId'), 40) || 'admin';
  const uploaderName = cleanText(form.get('uploaderName'), 80) || 'دبیر';

  const ext = fileExtension(file.name);
  const mime = DOC_MIMES[ext] ?? IMAGE_MIMES[ext];
  if (!mime) return errorJson('bad-file-type', 400);
  if (file.size > MAX_EXAM_BYTES) return errorJson('too-large', 413);
  if (file.size === 0) return errorJson('empty-file', 400);

  const id = makeId('e');
  const assetName = `exams-${id}.${ext}`;
  const release = await getRelease(env);
  const bytes = new Uint8Array(await file.arrayBuffer());
  const asset = await uploadAsset(env, release, assetName, mime, bytes);

  const record: ExamRecord = {
    id,
    title,
    subjectId,
    classId,
    kind,
    term,
    note,
    uploaderId,
    uploaderName,
    date: today(),
    fileName: cleanText(file.name, 120) || assetName,
    size: file.size,
    mime,
    assetName,
    assetId: asset.id,
  };

  try {
    const index = await readIndex<ExamRecord>(env, 'exams');
    index.unshift(record);
    await writeIndex(env, 'exams', index, `Add exam ${id}`);
  } catch (error) {
    await deleteAsset(env, asset.id);
    throw error;
  }
  return json(publicExam(record), 201);
}

async function handleUploadArticle(request: Request, env: Env): Promise<Response> {
  const form = await request.formData();
  const file = form.get('file');
  if (!(file instanceof File)) return errorJson('no-file', 400);

  const title = cleanText(form.get('title'), 120);
  if (title.length < 3) return errorJson('bad-title', 400);
  const category = cleanText(form.get('category'), 40) || 'عمومی';
  const excerpt = cleanText(form.get('excerpt'), 280);
  const content = cleanText(form.get('content'), MAX_ARTICLE_CONTENT);
  if (content.length < 20) return errorJson('bad-content', 400);
  const authorId = cleanText(form.get('authorId'), 40) || 'teacher';
  const authorName = cleanText(form.get('authorName'), 80) || 'دبیر';

  const ext = fileExtension(file.name);
  const mime = IMAGE_MIMES[ext];
  if (!mime) return errorJson('bad-image-type', 400);
  if (file.size > MAX_ARTICLE_IMAGE_BYTES) return errorJson('too-large', 413);
  if (file.size === 0) return errorJson('empty-file', 400);

  const id = makeId('a');
  const assetName = `blog-${id}.${ext}`;
  const release = await getRelease(env);
  const bytes = new Uint8Array(await file.arrayBuffer());
  const asset = await uploadAsset(env, release, assetName, mime, bytes);

  const record: ArticleRecord = {
    id,
    title,
    category,
    excerpt: excerpt || content.slice(0, 160),
    content,
    authorId,
    authorName,
    date: today(),
    imageName: cleanText(file.name, 120) || assetName,
    size: file.size,
    mime,
    assetName,
    assetId: asset.id,
  };

  try {
    const index = await readIndex<ArticleRecord>(env, 'articles');
    index.unshift(record);
    await writeIndex(env, 'articles', index, `Add article ${id}`);
  } catch (error) {
    await deleteAsset(env, asset.id);
    throw error;
  }
  return json(publicArticle(record, true), 201);
}

async function handleDelete(
  env: Env,
  type: 'media' | 'exams' | 'articles',
  id: string,
): Promise<Response> {
  const index = await readIndex<any>(env, type);
  const record = index.find((item) => item.id === id);
  if (!record) return errorJson('not-found', 404);
  const next = index.filter((item) => item.id !== id);
  await writeIndex(env, type, next, `Delete ${type} ${id}`);
  await deleteAsset(env, record.assetId);
  return json({ ok: true });
}

async function handleFile(
  env: Env,
  request: Request,
  assetName: string,
): Promise<Response> {
  if (!/^(media|exams|blog)-[a-z0-9-]+\.[a-z0-9]+$/i.test(assetName)) {
    return errorJson('not-found', 404);
  }
  const ext = assetName.split('.').pop()?.toLowerCase() ?? '';
  const mime =
    IMAGE_MIMES[ext] ?? VIDEO_MIMES[ext] ?? DOC_MIMES[ext] ?? 'application/octet-stream';

  const url = new URL(request.url);
  const wantsDownload = url.searchParams.get('download') === '1';
  const wantedName = cleanText(url.searchParams.get('name'), 120);

  const headers: Record<string, string> = {
    'User-Agent': 'arja-andish-3-site',
  };
  const range = request.headers.get('range');
  if (range) headers.Range = range;

  const upstream = await fetch(
    `https://github.com/${env.GITHUB_REPO}/releases/download/${RELEASE_TAG}/${assetName}`,
    { headers, redirect: 'follow' },
  );
  if (!upstream.ok && upstream.status !== 206) {
    return errorJson('not-found', upstream.status === 404 ? 404 : 502);
  }

  const out = new Headers();
  out.set('Content-Type', mime);
  out.set('Cache-Control', 'public, max-age=31536000, immutable');
  const length = upstream.headers.get('content-length');
  if (length) out.set('Content-Length', length);
  const contentRange = upstream.headers.get('content-range');
  if (contentRange) out.set('Content-Range', contentRange);
  out.set('Accept-Ranges', upstream.headers.get('accept-ranges') ?? 'bytes');

  if (wantsDownload && wantedName) {
    const asciiName = wantedName.replace(/[^\x20-\x7e]/g, '_').replace(/["\\]/g, '');
    out.set(
      'Content-Disposition',
      `attachment; filename="${asciiName || assetName}"; filename*=UTF-8''${encodeURIComponent(wantedName)}`,
    );
  } else {
    out.set('Content-Disposition', 'inline');
  }

  return new Response(upstream.body, { status: upstream.status, headers: out });
}

function isAllowedWrite(request: Request, env: Env): boolean {
  if (request.headers.get('x-arja-client') !== 'arja-andish-3') return false;
  const origin = request.headers.get('origin');
  if (!origin) return true;
  try {
    const source = new URL(origin);
    const host = new URL(request.url).hostname;
    const extraOrigins = (env.ALLOWED_ORIGINS ?? '')
      .split(',')
      .map((item) => item.trim().replace(/\/+$/, ''))
      .filter(Boolean);
    return (
      extraOrigins.includes('*') ||
      extraOrigins.some((item) => item === origin || item === source.hostname) ||
      source.hostname === host ||
      source.hostname === 'localhost' ||
      source.hostname === '127.0.0.1' ||
      source.hostname.endsWith('.pages.dev') ||
      source.hostname.endsWith('.freebuff.site')
    );
  } catch {
    return false;
  }
}

export async function onRequest(context: Ctx): Promise<Response> {
  const { request, env } = context;
  if (!env.GITHUB_TOKEN || !env.GITHUB_REPO || !env.STORAGE_BRANCH) {
    return errorJson('not-configured', 500);
  }

  const url = new URL(request.url);
  const parts = url.pathname
    .replace(/^\/api\/?/, '')
    .split('/')
    .filter(Boolean)
    .map((part) => decodeURIComponent(part));
  const method = request.method.toUpperCase();

  try {
    if (method === 'GET' && parts.length === 1 && parts[0] === 'library') {
      return await handleLibrary(env);
    }
    if (method === 'GET' && parts.length === 2 && parts[0] === 'files') {
      return await handleFile(env, request, parts[1]);
    }
    if (method !== 'GET' && !isAllowedWrite(request, env)) {
      return errorJson('forbidden', 403);
    }
    if (method === 'POST' && parts.length === 1 && parts[0] === 'media') {
      return await handleUploadMedia(request, env);
    }
    if (method === 'POST' && parts.length === 1 && parts[0] === 'exams') {
      return await handleUploadExam(request, env);
    }
    if (method === 'GET' && parts.length === 1 && parts[0] === 'articles') {
      const index = await readIndex<ArticleRecord>(env, 'articles');
      return json({ articles: index.map((record) => publicArticle(record, false)) });
    }
    if (method === 'GET' && parts.length === 2 && parts[0] === 'articles') {
      const index = await readIndex<ArticleRecord>(env, 'articles');
      const record = index.find((item) => item.id === parts[1]);
      if (!record) return errorJson('not-found', 404);
      return json(publicArticle(record, true));
    }
    if (method === 'POST' && parts.length === 1 && parts[0] === 'articles') {
      return await handleUploadArticle(request, env);
    }
    if (method === 'DELETE' && parts.length === 2 && parts[0] === 'articles') {
      return await handleDelete(env, 'articles', parts[1]);
    }
    if (method === 'DELETE' && parts.length === 2 && parts[0] === 'media') {
      return await handleDelete(env, 'media', parts[1]);
    }
    if (method === 'DELETE' && parts.length === 2 && parts[0] === 'exams') {
      return await handleDelete(env, 'exams', parts[1]);
    }
    if (method === 'GET' && parts.length === 1 && parts[0] === 'data') {
      return await handleGetData(env);
    }
    if (method === 'POST' && parts.length === 1 && parts[0] === 'data') {
      return await handleSaveData(request, env);
    }
    if (method === 'GET' && parts.length === 1 && parts[0] === 'accounts') {
      return await handleGetAccounts(request, env);
    }
    if (method === 'POST' && parts.length === 1 && parts[0] === 'accounts') {
      return await handleSaveAccounts(request, env);
    }
    if (method === 'GET' && parts.length === 1 && parts[0] === 'loginlog') {
      return await handleGetLoginLog(env);
    }
    if (method === 'POST' && parts.length === 1 && parts[0] === 'loginlog') {
      return await handleAppendLoginLog(request, env);
    }
    if (method === 'POST' && parts.length === 2 && parts[0] === 'auth' && parts[1] === 'login') {
      return await handleAuthLogin(request, env);
    }
    if (method === 'POST' && parts.length === 2 && parts[0] === 'auth' && parts[1] === 'register-admin') {
      return await handleAuthRegisterAdmin(request, env);
    }
    if (method === 'POST' && parts.length === 2 && parts[0] === 'auth' && parts[1] === 'register-teacher') {
      return await handleAuthRegisterTeacher(request, env);
    }
    if (method === 'GET' && parts.length === 2 && parts[0] === 'auth' && parts[1] === 'me') {
      return await handleAuthMe(request, env);
    }
    if (method === 'POST' && parts.length === 2 && parts[0] === 'auth' && parts[1] === 'change-password') {
      return await handleAuthChangePassword(request, env);
    }
    if (
      method === 'POST' &&
      parts.length === 3 &&
      parts[0] === 'auth' &&
      parts[1] === 'admin' &&
      parts[2] === 'set-password'
    ) {
      return await handleAdminSetPassword(request, env);
    }
    if (method === 'POST' && parts.length === 2 && parts[0] === 'auth' && parts[1] === 'logout') {
      return await handleAuthLogout();
    }
    return errorJson('not-found', 404);
  } catch {
    return errorJson('server-error', 500);
  }
}
