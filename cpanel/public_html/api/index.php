<?php
// API for the cPanel-hosted site (PHP 8.3).
//
// Same endpoints and data format as functions/api/[[route]].ts (the Cloudflare
// Pages Functions handler). Photos, clips and exam files are stored as GitHub
// release assets; lists and settings are JSON files on the storage branch.
//
// Secrets live outside the web root in /home/arjaha/arja-config.php:
//   ['GITHUB_TOKEN' => '...', 'GITHUB_REPO' => 'owner/name',
//    'STORAGE_BRANCH' => 'storage-data', 'JWT_SECRET' => '...']

declare(strict_types=1);

ini_set('display_errors', '0');
error_reporting(E_ALL);

const RELEASE_TAG = 'storage-v1';
const RELEASE_NAME = 'Arja Andish storage files';
const STORAGE_PREFIX = 'storage';
const AUTH_COOKIE = 'arja_session';
const AUTH_MAX_AGE = 60 * 60 * 24 * 7;
const DEFAULT_PASSWORD = '12345678';

const IMAGE_MIMES = [
    'jpg' => 'image/jpeg',
    'jpeg' => 'image/jpeg',
    'png' => 'image/png',
    'webp' => 'image/webp',
];
const VIDEO_MIMES = [
    'mp4' => 'video/mp4',
    'webm' => 'video/webm',
];
const DOC_MIMES = [
    'pdf' => 'application/pdf',
    'doc' => 'application/msword',
    'docx' => 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const MAX_VIDEO_BYTES = 30 * 1024 * 1024;
const MAX_EXAM_BYTES = 25 * 1024 * 1024;
const MAX_ARTICLE_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_ARTICLE_CONTENT = 50000;

/* ------------------------------- Helpers ------------------------------- */

function config(): array
{
    static $config = null;
    if ($config === null) {
        $path = dirname(__DIR__, 2) . '/arja-config.php';
        $loaded = is_file($path) ? require $path : null;
        $config = is_array($loaded) ? $loaded : [];
    }
    return $config;
}

function env_value(string $key, ?string $default = null): ?string
{
    $value = config()[$key] ?? null;
    if (!is_string($value) || $value === '') {
        return $default;
    }
    return $value;
}

function json_out(mixed $data, int $status = 200): never
{
    http_response_code($status);
    header_remove('X-Powered-By');
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function error_json(string $code, int $status): never
{
    json_out(['ok' => false, 'error' => $code], $status);
}

function clean_text(mixed $value, int $max): string
{
    $text = (string) ($value ?? '');
    $text = preg_replace('/[\x00-\x1F\x7F]/', ' ', $text) ?? '';
    $text = trim($text);
    return mb_substr($text, 0, $max, 'UTF-8');
}

function file_extension(string $name): string
{
    $parts = explode('.', $name);
    return count($parts) > 1 ? strtolower((string) array_pop($parts)) : '';
}

function make_id(string $prefix): string
{
    $token = '';
    for ($i = 0; $i < 4; $i++) {
        $token .= str_pad(base_convert((string) random_int(0, 255), 10, 36), 2, '0', STR_PAD_LEFT);
    }
    $ms = (int) floor(microtime(true) * 1000);
    return $prefix . '-' . base_convert((string) $ms, 10, 36) . '-' . $token;
}

function today(): string
{
    return gmdate('Y-m-d');
}

function b64url_encode(string $bytes): string
{
    return rtrim(strtr(base64_encode($bytes), '+/', '-_'), '=');
}

function b64url_decode(string $value): string
{
    $padded = strtr($value, '-_', '+/');
    $pad = (4 - strlen($padded) % 4) % 4;
    return base64_decode($padded . str_repeat('=', $pad)) ?: '';
}

function header_value(string $name): string
{
    $key = 'HTTP_' . strtoupper(str_replace('-', '_', $name));
    $value = $_SERVER[$key] ?? '';
    if ($value === '' && $name === 'content-type') {
        $value = $_SERVER['CONTENT_TYPE'] ?? '';
    }
    if ($value === '' && $name === 'content-length') {
        $value = $_SERVER['CONTENT_LENGTH'] ?? '';
    }
    return is_string($value) ? trim($value) : '';
}

/* ------------------------------ GitHub API ------------------------------ */

function gh_curl(string $url, string $method = 'GET', ?string $body = null, array $extraHeaders = [], ?string $contentType = null): array
{
    $ch = curl_init($url);
    $headers = array_merge([
        'Authorization: Bearer ' . env_value('GITHUB_TOKEN', ''),
        'Accept: application/vnd.github+json',
        'X-GitHub-Api-Version: 2022-11-28',
        'User-Agent: arja-andish-3-site',
    ], $extraHeaders);
    if ($body !== null && $contentType === null) {
        $contentType = 'application/json';
    }
    if ($contentType !== null) {
        $headers[] = 'Content-Type: ' . $contentType;
    }
    if ($body !== null) {
        $headers[] = 'Content-Length: ' . strlen($body);
    }
    $headers[] = 'Expect:';
    curl_setopt_array($ch, [
        CURLOPT_CUSTOMREQUEST => $method,
        CURLOPT_HTTPHEADER => $headers,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CONNECTTIMEOUT => 15,
        CURLOPT_TIMEOUT => 90,
    ]);
    if ($body !== null) {
        curl_setopt($ch, CURLOPT_POSTFIELDS, $body);
    }
    $responseBody = curl_exec($ch);
    $errno = curl_errno($ch);
    $status = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
    curl_close($ch);
    if ($errno !== 0 || !is_string($responseBody)) {
        return ['status' => 0, 'body' => '', 'json' => null];
    }
    return ['status' => $status, 'body' => $responseBody, 'json' => json_decode($responseBody, true)];
}

function gh(string $path, string $method = 'GET', mixed $payload = null): array
{
    $url = 'https://api.github.com/repos/' . env_value('GITHUB_REPO', '') . $path;
    $body = $payload === null ? null : json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    return gh_curl($url, $method, $body);
}

function read_index(string $type): array
{
    $branch = rawurlencode((string) env_value('STORAGE_BRANCH', 'storage-data'));
    $res = gh('/contents/' . STORAGE_PREFIX . '/' . $type . '/index.json?ref=' . $branch);
    if ($res['status'] === 404) {
        return [];
    }
    if ($res['status'] < 200 || $res['status'] >= 300) {
        throw new RuntimeException('index-read-' . $res['status']);
    }
    $content = $res['json']['content'] ?? null;
    if (!is_string($content) || $content === '') {
        return [];
    }
    $parsed = json_decode(base64_decode($content), true);
    return is_array($parsed) ? $parsed : [];
}

function write_index(string $type, array $items, string $message): void
{
    $branch = (string) env_value('STORAGE_BRANCH', 'storage-data');
    $path = STORAGE_PREFIX . '/' . $type . '/index.json';
    $contentBase64 = base64_encode(json_encode(
        array_values($items),
        JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES
    ));

    for ($attempt = 0; $attempt < 4; $attempt++) {
        $refRes = gh('/git/ref/heads/' . rawurlencode($branch));
        if ($refRes['status'] < 200 || $refRes['status'] >= 300) {
            throw new RuntimeException('branch-read-failed');
        }
        $commitSha = $refRes['json']['object']['sha'] ?? '';

        $commitRes = gh('/git/commits/' . $commitSha);
        if ($commitRes['status'] < 200 || $commitRes['status'] >= 300) {
            throw new RuntimeException('commit-read-failed');
        }
        $baseTree = $commitRes['json']['tree']['sha'] ?? '';

        $blobRes = gh('/git/blobs', 'POST', ['content' => $contentBase64, 'encoding' => 'base64']);
        if ($blobRes['status'] < 200 || $blobRes['status'] >= 300) {
            throw new RuntimeException('blob-create-failed');
        }
        $blobSha = $blobRes['json']['sha'] ?? '';

        $treeRes = gh('/git/trees', 'POST', [
            'base_tree' => $baseTree,
            'tree' => [['path' => $path, 'mode' => '100644', 'type' => 'blob', 'sha' => $blobSha]],
        ]);
        if ($treeRes['status'] < 200 || $treeRes['status'] >= 300) {
            throw new RuntimeException('tree-create-failed');
        }
        $newTree = $treeRes['json']['sha'] ?? '';

        $newCommitRes = gh('/git/commits', 'POST', [
            'message' => $message,
            'tree' => $newTree,
            'parents' => [$commitSha],
        ]);
        if ($newCommitRes['status'] < 200 || $newCommitRes['status'] >= 300) {
            throw new RuntimeException('commit-create-failed');
        }
        $newCommit = $newCommitRes['json']['sha'] ?? '';

        $patchRes = gh('/git/refs/heads/' . rawurlencode($branch), 'PATCH', [
            'sha' => $newCommit,
            'force' => false,
        ]);
        if ($patchRes['status'] >= 200 && $patchRes['status'] < 300) {
            return;
        }
        if ($patchRes['status'] !== 422) {
            throw new RuntimeException('branch-update-failed');
        }
    }
    throw new RuntimeException('branch-conflict');
}

function get_release(): array
{
    $res = gh('/releases/tags/' . RELEASE_TAG);
    if ($res['status'] === 404) {
        $created = gh('/releases', 'POST', [
            'tag_name' => RELEASE_TAG,
            'name' => RELEASE_NAME,
            'body' => 'Photos, clips and exam files uploaded from the school website',
            'draft' => false,
            'prerelease' => false,
        ]);
        if ($created['status'] >= 200 && $created['status'] < 300) {
            return $created['json'];
        }
        if ($created['status'] !== 422) {
            throw new RuntimeException('release-create-failed');
        }
        $res = gh('/releases/tags/' . RELEASE_TAG);
    }
    if ($res['status'] < 200 || $res['status'] >= 300) {
        throw new RuntimeException('release-read-failed');
    }
    return $res['json'];
}

function upload_asset(array $release, string $assetName, string $mime, string $bytes): array
{
    $base = preg_replace('/\{.*\}$/', '', (string) ($release['upload_url'] ?? ''));
    $url = $base . '?name=' . rawurlencode($assetName);
    $res = gh_curl(
        $url,
        'POST',
        $bytes,
        ['Accept: application/vnd.github+json'],
        $mime
    );
    if ($res['status'] < 200 || $res['status'] >= 300) {
        throw new RuntimeException('asset-upload-' . $res['status']);
    }
    return ['id' => (int) ($res['json']['id'] ?? 0)];
}

function delete_asset(int $assetId): void
{
    if ($assetId <= 0) {
        return;
    }
    try {
        gh('/releases/assets/' . $assetId, 'DELETE');
    } catch (Throwable) {
        // Leaving an unreferenced asset is harmless.
    }
}

function read_json_file(string $fileName): mixed
{
    $branch = rawurlencode((string) env_value('STORAGE_BRANCH', 'storage-data'));
    $res = gh('/contents/' . STORAGE_PREFIX . '/data/' . rawurlencode($fileName) . '?ref=' . $branch);
    if ($res['status'] === 404) {
        return null;
    }
    if ($res['status'] < 200 || $res['status'] >= 300) {
        throw new RuntimeException('data-read-' . $res['status']);
    }
    $content = $res['json']['content'] ?? null;
    if (!is_string($content) || $content === '') {
        return null;
    }
    return json_decode(base64_decode($content), true);
}

function write_json_file(string $fileName, mixed $value, string $message): void
{
    $branch = (string) env_value('STORAGE_BRANCH', 'storage-data');
    $path = STORAGE_PREFIX . '/data/' . $fileName;
    $contentBase64 = base64_encode(json_encode($value, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
    for ($attempt = 0; $attempt < 4; $attempt++) {
        $sha = null;
        $getRes = gh('/contents/' . $path . '?ref=' . rawurlencode($branch));
        if ($getRes['status'] >= 200 && $getRes['status'] < 300) {
            $sha = $getRes['json']['sha'] ?? null;
        } elseif ($getRes['status'] !== 404) {
            throw new RuntimeException('data-read-failed');
        }

        $body = [
            'message' => $message,
            'content' => $contentBase64,
            'branch' => $branch,
        ];
        if (is_string($sha) && $sha !== '') {
            $body['sha'] = $sha;
        }
        $putRes = gh('/contents/' . $path, 'PUT', $body);
        if ($putRes['status'] >= 200 && $putRes['status'] < 300) {
            return;
        }
        if ($putRes['status'] !== 409 && $putRes['status'] !== 422) {
            throw new RuntimeException('data-write-' . $putRes['status']);
        }
    }
    throw new RuntimeException('data-conflict');
}

/* -------------------------------- Auth --------------------------------- */

function hash_password(string $password, ?string $salt = null): array
{
    $iterations = 100000;
    $saltBytes = $salt !== null && $salt !== '' ? base64_decode($salt) : random_bytes(16);
    if (!is_string($saltBytes)) {
        $saltBytes = random_bytes(16);
    }
    $hash = hash_pbkdf2('sha256', $password, $saltBytes, $iterations, 32, true);
    return [
        'salt' => base64_encode($saltBytes),
        'hash' => base64_encode($hash),
        'iterations' => $iterations,
    ];
}

function verify_password(string $password, array $account): bool
{
    $salt = (string) ($account['salt'] ?? '');
    $expected = (string) ($account['passwordHash'] ?? '');
    if ($salt === '' || $expected === '') {
        return false;
    }
    $computed = hash_password($password, $salt)['hash'];
    return hash_equals($expected, $computed) && (int) ($account['iterations'] ?? 0) === 100000;
}

function jwt_secret(): string
{
    return (string) env_value('JWT_SECRET', (string) env_value('GITHUB_TOKEN', ''));
}

function seal_key(): string
{
    return hash('sha256', 'arja-password-seal|' . jwt_secret(), true);
}

function seal_password(string $plain): string
{
    $iv = random_bytes(12);
    $tag = '';
    $cipher = openssl_encrypt($plain, 'aes-256-gcm', seal_key(), OPENSSL_RAW_DATA, $iv, $tag, '', 16);
    if (!is_string($cipher)) {
        throw new RuntimeException('seal-failed');
    }
    return base64_encode($iv . $cipher . $tag);
}

function reveal_password(?string $sealed): ?string
{
    if (!is_string($sealed) || $sealed === '') {
        return null;
    }
    $bytes = base64_decode($sealed);
    if (!is_string($bytes) || strlen($bytes) < 12 + 16) {
        return null;
    }
    $iv = substr($bytes, 0, 12);
    $tag = substr($bytes, -16);
    $cipher = substr($bytes, 12, -16);
    $plain = openssl_decrypt($cipher, 'aes-256-gcm', seal_key(), OPENSSL_RAW_DATA, $iv, $tag);
    return is_string($plain) ? $plain : null;
}

function sign_jwt(array $payload): string
{
    $header = b64url_encode(json_encode(['alg' => 'HS256', 'typ' => 'JWT']));
    $body = b64url_encode(json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
    $data = $header . '.' . $body;
    $signature = hash_hmac('sha256', $data, jwt_secret(), true);
    return $data . '.' . b64url_encode($signature);
}

function verify_jwt(string $token): ?array
{
    $parts = explode('.', $token);
    if (count($parts) !== 3) {
        return null;
    }
    [$header, $body, $signature] = $parts;
    $data = $header . '.' . $body;
    $expected = hash_hmac('sha256', $data, jwt_secret(), true);
    if (!hash_equals($expected, b64url_decode($signature))) {
        return null;
    }
    $payload = json_decode(b64url_decode($body), true);
    if (!is_array($payload)) {
        return null;
    }
    if (isset($payload['exp']) && is_numeric($payload['exp']) && microtime(true) > (float) $payload['exp']) {
        return null;
    }
    return $payload;
}

function get_cookie(string $name): ?string
{
    $value = $_COOKIE[$name] ?? null;
    return is_string($value) && $value !== '' ? $value : null;
}

function set_auth_cookie(?string $value): string
{
    if ($value === null) {
        return AUTH_COOKIE . '=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0';
    }
    return AUTH_COOKIE . '=' . $value . '; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=' . AUTH_MAX_AGE;
}

function get_session_user(): ?array
{
    $token = get_cookie(AUTH_COOKIE);
    if ($token === null) {
        return null;
    }
    $payload = verify_jwt($token);
    if ($payload === null) {
        return null;
    }
    $user = [
        'id' => (string) ($payload['sub'] ?? ''),
        'username' => (string) ($payload['username'] ?? ''),
        'role' => (string) ($payload['role'] ?? ''),
        'name' => (string) ($payload['name'] ?? ''),
        'title' => (string) ($payload['title'] ?? ''),
    ];
    if (!empty($payload['profileId'])) {
        $user['profileId'] = (string) $payload['profileId'];
    }
    return $user;
}

function public_user(array $account): array
{
    $user = [
        'id' => (string) ($account['id'] ?? ''),
        'username' => (string) ($account['username'] ?? ''),
        'role' => (string) ($account['role'] ?? ''),
        'name' => (string) ($account['name'] ?? ''),
        'title' => (string) ($account['title'] ?? ''),
    ];
    if (!empty($account['profileId'])) {
        $user['profileId'] = (string) $account['profileId'];
    }
    return $user;
}

function public_user_no_profile(array $account): array
{
    $user = [
        'id' => (string) ($account['id'] ?? ''),
        'username' => (string) ($account['username'] ?? ''),
        'role' => (string) ($account['role'] ?? ''),
        'name' => (string) ($account['name'] ?? ''),
        'title' => (string) ($account['title'] ?? ''),
    ];
    if (isset($account['profileId'])) {
        $user['profileId'] = (string) $account['profileId'];
    }
    return $user;
}

function read_accounts(): array
{
    $data = read_json_file('accounts.json');
    $accounts = is_array($data) ? array_values($data) : [];
    $changed = false;

    // Migrate legacy plaintext passwords to hashed + sealed form.
    foreach ($accounts as &$account) {
        $legacy = $account['password'] ?? null;
        if (is_string($legacy) && $legacy !== '' && empty($account['passwordHash'])) {
            $hashed = hash_password($legacy);
            $account['passwordHash'] = $hashed['hash'];
            $account['salt'] = $hashed['salt'];
            $account['iterations'] = $hashed['iterations'];
            $account['passwordSealed'] = seal_password($legacy);
            unset($account['password']);
            $changed = true;
        } elseif (is_string($legacy) && $legacy !== '' && empty($account['passwordSealed'])) {
            $account['passwordSealed'] = seal_password($legacy);
            unset($account['password']);
            $changed = true;
        }
    }
    unset($account);

    foreach ($accounts as &$account) {
        if (!empty($account['passwordSealed'])) {
            continue;
        }
        if (verify_password(DEFAULT_PASSWORD, $account)) {
            $account['passwordSealed'] = seal_password(DEFAULT_PASSWORD);
            $changed = true;
        }
    }
    unset($account);

    $defaults = [
        ['username' => 'admin', 'password' => DEFAULT_PASSWORD, 'role' => 'admin', 'name' => 'مدیر', 'title' => 'مدیر'],
        ['username' => 'moallem', 'password' => DEFAULT_PASSWORD, 'role' => 'teacher', 'name' => 'دکتر سارا رضایی', 'title' => 'دبیر ریاضی و فیزیک', 'profileId' => 't1'],
        ['username' => 'negar', 'password' => DEFAULT_PASSWORD, 'role' => 'student', 'name' => 'نگار احمدی', 'title' => 'دانش‌آموز پایه دهم تجربی', 'profileId' => 's1'],
        ['username' => 'valed', 'password' => DEFAULT_PASSWORD, 'role' => 'parent', 'name' => 'مریم احمدی', 'title' => 'ولی دانش‌آموزان', 'profileId' => 'p1'],
    ];
    foreach ($defaults as $item) {
        $exists = false;
        foreach ($accounts as $acc) {
            if (strtolower((string) ($acc['username'] ?? '')) === strtolower($item['username'])) {
                $exists = true;
                break;
            }
        }
        if ($exists) {
            continue;
        }
        $hashed = hash_password($item['password']);
        $account = [
            'id' => 'u-' . $item['role'] . '-' . $item['username'],
            'username' => $item['username'],
            'role' => $item['role'],
            'name' => $item['name'],
            'title' => $item['title'],
        ];
        if (isset($item['profileId'])) {
            $account['profileId'] = $item['profileId'];
        }
        $account['passwordHash'] = $hashed['hash'];
        $account['salt'] = $hashed['salt'];
        $account['iterations'] = $hashed['iterations'];
        $account['passwordSealed'] = seal_password($item['password']);
        $accounts[] = $account;
        $changed = true;
    }

    if ($changed) {
        write_json_file('accounts.json', $accounts, 'Update accounts');
    }
    return $accounts;
}

function save_accounts(array $accounts): void
{
    write_json_file('accounts.json', array_values($accounts), 'Update accounts');
}

function issue_session(array $user, int $status): never
{
    $token = sign_jwt([
        'sub' => $user['id'],
        'username' => $user['username'],
        'role' => $user['role'],
        'name' => $user['name'],
        'title' => $user['title'],
        'profileId' => $user['profileId'] ?? null,
        'exp' => time() + AUTH_MAX_AGE,
    ]);
    header('Set-Cookie: ' . set_auth_cookie($token), false);
    json_out(['ok' => true, 'user' => $user], $status);
}

function append_login_log(array $entry): void
{
    try {
        $current = read_json_file('loginlog.json');
        $list = is_array($current) ? $current : [];
        array_unshift($list, $entry);
        write_json_file('loginlog.json', array_slice($list, 0, 500), 'Append login log');
    } catch (Throwable) {
        // Ignore log errors.
    }
}

function read_json_body(): mixed
{
    $raw = file_get_contents('php://input');
    if (!is_string($raw) || $raw === '') {
        return null;
    }
    return json_decode($raw, true);
}

/* ------------------------------- Handlers ------------------------------- */

function handle_library(): never
{
    $media = read_index('media');
    $exams = read_index('exams');
    json_out([
        'media' => array_map('public_media', $media),
        'exams' => array_map('public_exam', $exams),
    ]);
}

function public_media(array $record): array
{
    return [
        'id' => $record['id'] ?? '',
        'kind' => $record['kind'] ?? '',
        'caption' => $record['caption'] ?? '',
        'date' => $record['date'] ?? '',
        'src' => '/api/files/' . ($record['assetName'] ?? '') . '?v=' . ($record['assetId'] ?? ''),
        'name' => $record['name'] ?? '',
        'size' => $record['size'] ?? 0,
        'mime' => $record['mime'] ?? '',
    ];
}

function public_exam(array $record): array
{
    return [
        'id' => $record['id'] ?? '',
        'title' => $record['title'] ?? '',
        'subjectId' => $record['subjectId'] ?? '',
        'classId' => $record['classId'] ?? '',
        'kind' => $record['kind'] ?? '',
        'term' => $record['term'] ?? '',
        'note' => $record['note'] ?? '',
        'uploaderId' => $record['uploaderId'] ?? '',
        'uploaderName' => $record['uploaderName'] ?? '',
        'date' => $record['date'] ?? '',
        'src' => '/api/files/' . ($record['assetName'] ?? '') . '?v=' . ($record['assetId'] ?? '')
            . '&download=1&name=' . rawurlencode((string) ($record['fileName'] ?? '')),
        'fileName' => $record['fileName'] ?? '',
        'size' => $record['size'] ?? 0,
        'mime' => $record['mime'] ?? '',
    ];
}

function public_article(array $record, bool $full = false): array
{
    $base = [
        'id' => $record['id'] ?? '',
        'title' => $record['title'] ?? '',
        'category' => $record['category'] ?? '',
        'excerpt' => $record['excerpt'] ?? '',
        'authorId' => $record['authorId'] ?? '',
        'authorName' => $record['authorName'] ?? '',
        'date' => $record['date'] ?? '',
        'src' => '/api/files/' . ($record['assetName'] ?? '') . '?v=' . ($record['assetId'] ?? ''),
        'imageName' => $record['imageName'] ?? '',
        'size' => $record['size'] ?? 0,
        'mime' => $record['mime'] ?? '',
    ];
    if (!$full) {
        return $base;
    }
    $base['content'] = $record['content'] ?? '';
    $base['authorId'] = $record['authorId'] ?? '';
    return $base;
}

function uploaded_file(): ?array
{
    $file = $_FILES['file'] ?? null;
    if (!is_array($file) || !isset($file['tmp_name']) || ($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
        return null;
    }
    if (!is_uploaded_file($file['tmp_name'])) {
        return null;
    }
    return $file;
}

function handle_upload_media(): never
{
    $file = uploaded_file();
    if ($file === null) {
        error_json('no-file', 400);
    }
    $kind = clean_text($_POST['kind'] ?? '', 10);
    if ($kind !== 'image' && $kind !== 'video') {
        error_json('bad-kind', 400);
    }
    $name = (string) $file['name'];
    $ext = file_extension($name);
    $mime = $kind === 'image' ? (IMAGE_MIMES[$ext] ?? null) : (VIDEO_MIMES[$ext] ?? null);
    if ($mime === null) {
        error_json($kind === 'image' ? 'bad-image-type' : 'bad-video-type', 400);
    }
    $size = (int) $file['size'];
    $limit = $kind === 'image' ? MAX_IMAGE_BYTES : MAX_VIDEO_BYTES;
    if ($size > $limit) {
        error_json('too-large', 413);
    }
    if ($size === 0) {
        error_json('empty-file', 400);
    }

    $id = make_id('m');
    $assetName = 'media-' . $id . '.' . $ext;
    $release = get_release();
    $bytes = file_get_contents($file['tmp_name']);
    $asset = upload_asset($release, $assetName, $mime, is_string($bytes) ? $bytes : '');

    $record = [
        'id' => $id,
        'kind' => $kind,
        'caption' => clean_text($_POST['caption'] ?? '', 140),
        'date' => today(),
        'name' => clean_text($name, 120) ?: $assetName,
        'size' => $size,
        'mime' => $mime,
        'assetName' => $assetName,
        'assetId' => $asset['id'],
    ];

    try {
        $index = read_index('media');
        array_unshift($index, $record);
        write_index('media', $index, 'Add media ' . $id);
    } catch (Throwable $error) {
        delete_asset($asset['id']);
        throw $error;
    }
    json_out(public_media($record), 201);
}

function handle_upload_exam(): never
{
    $file = uploaded_file();
    if ($file === null) {
        error_json('no-file', 400);
    }
    $title = clean_text($_POST['title'] ?? '', 90);
    if (mb_strlen($title) < 3) {
        error_json('bad-title', 400);
    }
    $subjectId = clean_text($_POST['subjectId'] ?? '', 40);
    if ($subjectId === '') {
        error_json('bad-subject', 400);
    }
    $classId = clean_text($_POST['classId'] ?? '', 40) ?: 'all';
    $kind = clean_text($_POST['kind'] ?? '', 10) === 'exam' ? 'exam' : 'sample';
    $term = clean_text($_POST['term'] ?? '', 10) === 'term2' ? 'term2' : 'term1';
    $note = clean_text($_POST['note'] ?? '', 160);
    $uploaderId = clean_text($_POST['uploaderId'] ?? '', 40) ?: 'admin';
    $uploaderName = clean_text($_POST['uploaderName'] ?? '', 80) ?: 'دبیر';

    $name = (string) $file['name'];
    $ext = file_extension($name);
    $mime = DOC_MIMES[$ext] ?? IMAGE_MIMES[$ext] ?? null;
    if ($mime === null) {
        error_json('bad-file-type', 400);
    }
    $size = (int) $file['size'];
    if ($size > MAX_EXAM_BYTES) {
        error_json('too-large', 413);
    }
    if ($size === 0) {
        error_json('empty-file', 400);
    }

    $id = make_id('e');
    $assetName = 'exams-' . $id . '.' . $ext;
    $release = get_release();
    $bytes = file_get_contents($file['tmp_name']);
    $asset = upload_asset($release, $assetName, $mime, is_string($bytes) ? $bytes : '');

    $record = [
        'id' => $id,
        'title' => $title,
        'subjectId' => $subjectId,
        'classId' => $classId,
        'kind' => $kind,
        'term' => $term,
        'note' => $note,
        'uploaderId' => $uploaderId,
        'uploaderName' => $uploaderName,
        'date' => today(),
        'fileName' => clean_text($name, 120) ?: $assetName,
        'size' => $size,
        'mime' => $mime,
        'assetName' => $assetName,
        'assetId' => $asset['id'],
    ];

    try {
        $index = read_index('exams');
        array_unshift($index, $record);
        write_index('exams', $index, 'Add exam ' . $id);
    } catch (Throwable $error) {
        delete_asset($asset['id']);
        throw $error;
    }
    json_out(public_exam($record), 201);
}

function handle_upload_article(): never
{
    $file = uploaded_file();
    if ($file === null) {
        error_json('no-file', 400);
    }
    $title = clean_text($_POST['title'] ?? '', 120);
    if (mb_strlen($title) < 3) {
        error_json('bad-title', 400);
    }
    $category = clean_text($_POST['category'] ?? '', 40) ?: 'عمومی';
    $excerpt = clean_text($_POST['excerpt'] ?? '', 280);
    $content = clean_text($_POST['content'] ?? '', MAX_ARTICLE_CONTENT);
    if (mb_strlen($content) < 20) {
        error_json('bad-content', 400);
    }
    $authorId = clean_text($_POST['authorId'] ?? '', 40) ?: 'teacher';
    $authorName = clean_text($_POST['authorName'] ?? '', 80) ?: 'دبیر';

    $name = (string) $file['name'];
    $ext = file_extension($name);
    $mime = IMAGE_MIMES[$ext] ?? null;
    if ($mime === null) {
        error_json('bad-image-type', 400);
    }
    $size = (int) $file['size'];
    if ($size > MAX_ARTICLE_IMAGE_BYTES) {
        error_json('too-large', 413);
    }
    if ($size === 0) {
        error_json('empty-file', 400);
    }

    $id = make_id('a');
    $assetName = 'blog-' . $id . '.' . $ext;
    $release = get_release();
    $bytes = file_get_contents($file['tmp_name']);
    $asset = upload_asset($release, $assetName, $mime, is_string($bytes) ? $bytes : '');

    $record = [
        'id' => $id,
        'title' => $title,
        'category' => $category,
        'excerpt' => $excerpt !== '' ? $excerpt : mb_substr($content, 0, 160, 'UTF-8'),
        'content' => $content,
        'authorId' => $authorId,
        'authorName' => $authorName,
        'date' => today(),
        'imageName' => clean_text($name, 120) ?: $assetName,
        'size' => $size,
        'mime' => $mime,
        'assetName' => $assetName,
        'assetId' => $asset['id'],
    ];

    try {
        $index = read_index('articles');
        array_unshift($index, $record);
        write_index('articles', $index, 'Add article ' . $id);
    } catch (Throwable $error) {
        delete_asset($asset['id']);
        throw $error;
    }
    json_out(public_article($record, true), 201);
}

function handle_delete(string $type, string $id): never
{
    $index = read_index($type);
    $record = null;
    foreach ($index as $item) {
        if (($item['id'] ?? '') === $id) {
            $record = $item;
            break;
        }
    }
    if ($record === null) {
        error_json('not-found', 404);
    }
    $next = array_values(array_filter($index, static fn (array $item): bool => ($item['id'] ?? '') !== $id));
    write_index($type, $next, 'Delete ' . $type . ' ' . $id);
    delete_asset((int) ($record['assetId'] ?? 0));
    json_out(['ok' => true]);
}

function handle_file(string $assetName): never
{
    if (!preg_match('/^(media|exams|blog)-[a-z0-9-]+\.[a-z0-9]+$/i', $assetName)) {
        error_json('not-found', 404);
    }
    $ext = strtolower((string) pathinfo($assetName, PATHINFO_EXTENSION));
    $mime = IMAGE_MIMES[$ext] ?? VIDEO_MIMES[$ext] ?? DOC_MIMES[$ext] ?? 'application/octet-stream';

    $wantsDownload = ($_GET['download'] ?? '') === '1';
    $wantedName = clean_text($_GET['name'] ?? '', 120);

    $url = 'https://github.com/' . env_value('GITHUB_REPO', '') . '/releases/download/' . RELEASE_TAG . '/' . rawurlencode($assetName);
    $forwardHeaders = ['User-Agent: arja-andish-3-site'];
    $range = header_value('range');
    if ($range !== '') {
        $forwardHeaders[] = 'Range: ' . $range;
    }

    $status = 0;
    $upstreamHeaders = [];
    $started = false;

    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_HTTPHEADER => $forwardHeaders,
        CURLOPT_FOLLOWLOCATION => true,
        CURLOPT_MAXREDIRS => 5,
        CURLOPT_CONNECTTIMEOUT => 15,
        CURLOPT_TIMEOUT => 300,
        CURLOPT_HEADERFUNCTION => static function ($handle, string $line) use (&$status, &$upstreamHeaders): int {
            $length = strlen($line);
            $trim = trim($line);
            if ($trim === '') {
                return $length;
            }
            if (stripos($trim, 'HTTP/') === 0) {
                $parts = explode(' ', $trim);
                $code = isset($parts[1]) ? (int) $parts[1] : 0;
                if ($code >= 100) {
                    $status = $code;
                    $upstreamHeaders = [];
                }
                return $length;
            }
            $name = strtolower(trim(explode(':', $trim, 2)[0] ?? ''));
            if (!in_array($name, ['transfer-encoding', 'connection', 'content-encoding', 'set-cookie'], true)) {
                $upstreamHeaders[] = $trim;
            }
            return $length;
        },
        CURLOPT_WRITEFUNCTION => static function ($handle, string $chunk) use (&$status, &$upstreamHeaders, &$started, $mime, $wantsDownload, $wantedName, $assetName): int {
            $ok = $status === 200 || $status === 206;
            if (!$started) {
                $started = true;
                if (!$ok) {
                    return strlen($chunk);
                }
                http_response_code($status);
                header_remove('X-Powered-By');
                header_remove('Content-Type');
                foreach ($upstreamHeaders as $line) {
                    $name = strtolower(trim(explode(':', $line, 2)[0] ?? ''));
                    if (in_array($name, ['content-length', 'content-type', 'content-range', 'accept-ranges', 'etag', 'last-modified'], true)) {
                        header($line, $name === 'content-type');
                    }
                }
                header('Content-Type: ' . $mime, true);
                header('Cache-Control: public, max-age=31536000, immutable', true);
                header('Accept-Ranges: bytes', true);
                if ($wantsDownload && $wantedName !== '') {
                    $asciiName = preg_replace('/[^\x20-\x7e]/', '_', $wantedName) ?? 'file';
                    $asciiName = str_replace(['"', '\\'], '', $asciiName);
                    header(
                        'Content-Disposition: attachment; filename="' . ($asciiName !== '' ? $asciiName : $assetName)
                        . '"; filename*=UTF-8\'\'' . rawurlencode($wantedName),
                        true
                    );
                } else {
                    header('Content-Disposition: inline', true);
                }
            }
            if (!$ok) {
                return strlen($chunk);
            }
            echo $chunk;
            flush();
            return strlen($chunk);
        },
    ]);
    curl_exec($ch);
    $errno = curl_errno($ch);
    curl_close($ch);

    if (!$started) {
        if ($errno !== 0 || $status === 0) {
            error_json('bad-gateway', 502);
        }
        error_json('not-found', $status === 404 ? 404 : 502);
    }
    if ($status !== 200 && $status !== 206) {
        error_json('not-found', $status === 404 ? 404 : 502);
    }
    exit;
}

function is_allowed_write(): bool
{
    if (header_value('x-arja-client') !== 'arja-andish-3') {
        return false;
    }
    $origin = header_value('origin');
    if ($origin === '') {
        return true;
    }
    $sourceHost = parse_url($origin, PHP_URL_HOST);
    if (!is_string($sourceHost) || $sourceHost === '') {
        return false;
    }
    $selfHost = parse_url('https://' . ($_SERVER['HTTP_HOST'] ?? ''), PHP_URL_HOST);
    $extraOrigins = array_values(array_filter(array_map(
        static fn (string $item): string => rtrim(trim($item), '/'),
        explode(',', (string) env_value('ALLOWED_ORIGINS', ''))
    )));
    foreach ($extraOrigins as $item) {
        if ($item === '*' || $item === $origin || $item === $sourceHost) {
            return true;
        }
    }
    return $sourceHost === $selfHost
        || $sourceHost === 'localhost'
        || $sourceHost === '127.0.0.1'
        || str_ends_with($sourceHost, '.pages.dev')
        || str_ends_with($sourceHost, '.freebuff.site')
        || str_ends_with($sourceHost, '.cloudylink.com');
}

/* -------------------------------- Router -------------------------------- */

$method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
$requestUri = (string) ($_SERVER['REQUEST_URI'] ?? '/');
$path = (string) (parse_url($requestUri, PHP_URL_PATH) ?? '/');
$relative = preg_replace('#^/api/?#', '', $path) ?? '';
$parts = array_values(array_filter(explode('/', $relative), static fn (string $part): bool => $part !== ''));
$parts = array_map('rawurldecode', $parts);

if (
    env_value('GITHUB_TOKEN') === null
    || env_value('GITHUB_REPO') === null
    || env_value('STORAGE_BRANCH') === null
) {
    error_json('not-configured', 500);
}

try {
    if ($method === 'GET' && count($parts) === 1 && $parts[0] === 'library') {
        handle_library();
    }
    if ($method === 'GET' && count($parts) === 1 && $parts[0] === 'health') {
        json_out(['ok' => true, 'service' => 'arja-andish-3-api', 'configured' => true]);
    }
    if ($method === 'GET' && count($parts) === 2 && $parts[0] === 'files') {
        handle_file($parts[1]);
    }
    if ($method !== 'GET' && !is_allowed_write()) {
        error_json('forbidden', 403);
    }
    if ($method === 'POST' && count($parts) === 1 && $parts[0] === 'media') {
        handle_upload_media();
    }
    if ($method === 'POST' && count($parts) === 1 && $parts[0] === 'exams') {
        handle_upload_exam();
    }
    if ($method === 'GET' && count($parts) === 1 && $parts[0] === 'articles') {
        $index = read_index('articles');
        json_out(['articles' => array_map(static fn (array $record): array => public_article($record, false), $index)]);
    }
    if ($method === 'GET' && count($parts) === 2 && $parts[0] === 'articles') {
        $index = read_index('articles');
        foreach ($index as $record) {
            if (($record['id'] ?? '') === $parts[1]) {
                json_out(public_article($record, true));
            }
        }
        error_json('not-found', 404);
    }
    if ($method === 'POST' && count($parts) === 1 && $parts[0] === 'articles') {
        handle_upload_article();
    }
    if ($method === 'DELETE' && count($parts) === 2 && $parts[0] === 'articles') {
        handle_delete('articles', $parts[1]);
    }
    if ($method === 'DELETE' && count($parts) === 2 && $parts[0] === 'media') {
        handle_delete('media', $parts[1]);
    }
    if ($method === 'DELETE' && count($parts) === 2 && $parts[0] === 'exams') {
        handle_delete('exams', $parts[1]);
    }
    if ($method === 'GET' && count($parts) === 1 && $parts[0] === 'data') {
        $data = read_json_file('school.json');
        json_out($data);
    }
    if ($method === 'POST' && count($parts) === 1 && $parts[0] === 'data') {
        $payload = read_json_body();
        if ($payload === null) {
            error_json('bad-data', 400);
        }
        write_json_file('school.json', $payload, 'Update school data');
        json_out(['ok' => true]);
    }
    if ($method === 'GET' && count($parts) === 1 && $parts[0] === 'accounts') {
        $user = get_session_user();
        if ($user === null) {
            error_json('unauthorized', 401);
        }
        if ($user['role'] !== 'admin') {
            error_json('forbidden', 403);
        }
        $list = [];
        foreach (read_accounts() as $account) {
            $entry = public_user_no_profile($account);
            $entry['password'] = reveal_password($account['passwordSealed'] ?? null);
            $list[] = $entry;
        }
        json_out($list);
    }
    if ($method === 'POST' && count($parts) === 1 && $parts[0] === 'accounts') {
        $user = get_session_user();
        if ($user === null) {
            error_json('unauthorized', 401);
        }
        if ($user['role'] !== 'admin') {
            error_json('forbidden', 403);
        }
        $payload = read_json_body();
        if (!is_array($payload)) {
            error_json('bad-accounts', 400);
        }
        write_json_file('accounts.json', $payload, 'Update accounts');
        json_out(['ok' => true]);
    }
    if ($method === 'GET' && count($parts) === 1 && $parts[0] === 'loginlog') {
        $data = read_json_file('loginlog.json');
        json_out(is_array($data) ? $data : []);
    }
    if ($method === 'POST' && count($parts) === 1 && $parts[0] === 'loginlog') {
        $payload = read_json_body();
        if (!is_array($payload) || array_is_list($payload)) {
            error_json('bad-entry', 400);
        }
        $current = read_json_file('loginlog.json');
        $list = is_array($current) ? $current : [];
        array_unshift($list, $payload);
        write_json_file('loginlog.json', array_slice($list, 0, 500), 'Append login log');
        json_out(['ok' => true]);
    }
    if ($method === 'POST' && count($parts) === 2 && $parts[0] === 'auth' && $parts[1] === 'login') {
        $payload = read_json_body();
        $username = strtolower(trim((string) ($payload['username'] ?? '')));
        $password = (string) ($payload['password'] ?? '');
        $role = trim((string) ($payload['role'] ?? ''));
        if ($username === '' || $password === '') {
            error_json('bad-credentials', 400);
        }
        $accounts = read_accounts();
        $account = null;
        foreach ($accounts as $item) {
            if (strtolower((string) ($item['username'] ?? '')) === $username) {
                $account = $item;
                break;
            }
        }
        if ($account === null) {
            error_json('invalid-login', 401);
        }
        if ($role !== '' && ($account['role'] ?? '') !== $role) {
            error_json('wrong-role', 401);
        }
        if (!verify_password($password, $account)) {
            error_json('invalid-login', 401);
        }
        $user = public_user($account);
        $ip = header_value('cf-connecting-ip');
        if ($ip === '') {
            $ip = header_value('x-forwarded-for');
        }
        if ($ip === '') {
            $ip = (string) ($_SERVER['REMOTE_ADDR'] ?? '');
        }
        $ip = trim(explode(',', $ip)[0]);
        append_login_log([
            'id' => 'l-' . (int) floor(microtime(true) * 1000) . '-' . substr(bin2hex(random_bytes(4)), 0, 5),
            'name' => $user['name'],
            'username' => $user['username'],
            'role' => $user['role'],
            'ip' => $ip,
            'at' => gmdate('Y-m-d\TH:i:s.v\Z'),
        ]);
        header('Set-Cookie: ' . set_auth_cookie(sign_jwt([
            'sub' => $user['id'],
            'username' => $user['username'],
            'role' => $user['role'],
            'name' => $user['name'],
            'title' => $user['title'],
            'profileId' => $user['profileId'] ?? null,
            'exp' => time() + AUTH_MAX_AGE,
        ])), false);
        json_out(['ok' => true, 'user' => $user]);
    }
    if ($method === 'POST' && count($parts) === 2 && $parts[0] === 'auth' && $parts[1] === 'register-admin') {
        $payload = read_json_body();
        $username = strtolower(trim((string) ($payload['username'] ?? '')));
        $password = (string) ($payload['password'] ?? '');
        $name = trim((string) ($payload['name'] ?? '')) ?: 'مدیر';
        if (strlen($username) < 3) {
            error_json('bad-username', 400);
        }
        if (strlen($password) < 6) {
            error_json('bad-password', 400);
        }
        $accounts = read_accounts();
        foreach ($accounts as $item) {
            if (strtolower((string) ($item['username'] ?? '')) === $username) {
                error_json('username-taken', 409);
            }
        }
        $hashed = hash_password($password);
        $account = [
            'id' => 'u-' . (int) floor(microtime(true) * 1000),
            'username' => $username,
            'role' => 'admin',
            'name' => $name,
            'title' => 'مدیر',
            'passwordHash' => $hashed['hash'],
            'salt' => $hashed['salt'],
            'iterations' => $hashed['iterations'],
        ];
        $accounts[] = $account;
        save_accounts($accounts);
        issue_session(public_user_no_profile($account), 201);
    }
    if ($method === 'POST' && count($parts) === 2 && $parts[0] === 'auth' && $parts[1] === 'register-teacher') {
        $payload = read_json_body();
        $email = strtolower(trim((string) ($payload['email'] ?? '')));
        $password = (string) ($payload['password'] ?? '');
        $name = trim((string) ($payload['name'] ?? ''));
        if ($name === '') {
            $name = explode('@', $email)[0] ?: 'دبیر';
        }
        if (!preg_match('/^[^\s@]+@[^\s@]+\.[^\s@]+$/', $email)) {
            error_json('bad-email', 400);
        }
        if (strlen($password) < 6) {
            error_json('bad-password', 400);
        }
        $accounts = read_accounts();
        foreach ($accounts as $item) {
            if (strtolower((string) ($item['username'] ?? '')) === $email) {
                error_json('email-taken', 409);
            }
        }
        $hashed = hash_password($password);
        $account = [
            'id' => 'u-' . (int) floor(microtime(true) * 1000),
            'username' => $email,
            'role' => 'teacher',
            'name' => $name,
            'title' => 'دبیر',
            'profileId' => 't-' . (int) floor(microtime(true) * 1000),
            'passwordHash' => $hashed['hash'],
            'salt' => $hashed['salt'],
            'iterations' => $hashed['iterations'],
        ];
        $accounts[] = $account;
        save_accounts($accounts);
        issue_session(public_user_no_profile($account), 201);
    }
    if ($method === 'GET' && count($parts) === 2 && $parts[0] === 'auth' && $parts[1] === 'me') {
        $token = get_cookie(AUTH_COOKIE);
        if ($token === null) {
            error_json('unauthorized', 401);
        }
        $payload = verify_jwt($token);
        if ($payload === null) {
            error_json('unauthorized', 401);
        }
        $user = [
            'id' => (string) ($payload['sub'] ?? ''),
            'username' => (string) ($payload['username'] ?? ''),
            'role' => (string) ($payload['role'] ?? ''),
            'name' => (string) ($payload['name'] ?? ''),
            'title' => (string) ($payload['title'] ?? ''),
        ];
        if (!empty($payload['profileId'])) {
            $user['profileId'] = (string) $payload['profileId'];
        }
        json_out(['user' => $user]);
    }
    if ($method === 'POST' && count($parts) === 2 && $parts[0] === 'auth' && $parts[1] === 'change-password') {
        $user = get_session_user();
        if ($user === null) {
            error_json('unauthorized', 401);
        }
        $payload = read_json_body();
        $currentPassword = (string) ($payload['currentPassword'] ?? '');
        $newPassword = (string) ($payload['newPassword'] ?? '');
        if ($currentPassword === '') {
            error_json('bad-credentials', 400);
        }
        if (strlen($newPassword) < 6) {
            error_json('bad-password', 400);
        }
        $accounts = read_accounts();
        $foundIndex = null;
        foreach ($accounts as $index => $item) {
            if (strtolower((string) ($item['username'] ?? '')) === strtolower($user['username'])) {
                $foundIndex = $index;
                break;
            }
        }
        if ($foundIndex === null) {
            error_json('unauthorized', 401);
        }
        $account = $accounts[$foundIndex];
        if (!verify_password($currentPassword, $account)) {
            error_json('wrong-password', 401);
        }
        $hashed = hash_password($newPassword);
        $account['passwordHash'] = $hashed['hash'];
        $account['salt'] = $hashed['salt'];
        $account['iterations'] = $hashed['iterations'];
        $account['passwordSealed'] = seal_password($newPassword);
        $accounts[$foundIndex] = $account;
        save_accounts($accounts);
        json_out(['ok' => true]);
    }
    if ($method === 'POST' && count($parts) === 3 && $parts[0] === 'auth' && $parts[1] === 'admin' && $parts[2] === 'set-password') {
        $user = get_session_user();
        if ($user === null) {
            error_json('unauthorized', 401);
        }
        if ($user['role'] !== 'admin') {
            error_json('forbidden', 403);
        }
        $payload = read_json_body();
        $username = strtolower(trim((string) ($payload['username'] ?? '')));
        $password = (string) ($payload['password'] ?? '');
        if ($username === '') {
            error_json('bad-username', 400);
        }
        if (strlen($password) < 6) {
            error_json('bad-password', 400);
        }
        $accounts = read_accounts();
        $foundIndex = null;
        foreach ($accounts as $index => $item) {
            if (strtolower((string) ($item['username'] ?? '')) === $username) {
                $foundIndex = $index;
                break;
            }
        }
        if ($foundIndex === null) {
            error_json('not-found', 404);
        }
        $account = $accounts[$foundIndex];
        $hashed = hash_password($password);
        $account['passwordHash'] = $hashed['hash'];
        $account['salt'] = $hashed['salt'];
        $account['iterations'] = $hashed['iterations'];
        $account['passwordSealed'] = seal_password($password);
        $accounts[$foundIndex] = $account;
        save_accounts($accounts);
        json_out(['ok' => true]);
    }
    if ($method === 'POST' && count($parts) === 2 && $parts[0] === 'auth' && $parts[1] === 'logout') {
        header('Set-Cookie: ' . set_auth_cookie(null), false);
        json_out(['ok' => true]);
    }
    error_json('not-found', 404);
} catch (Throwable $error) {
    error_log('arja-api error: ' . $error->getMessage());
    error_json('server-error', 500);
}
