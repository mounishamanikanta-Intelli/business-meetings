/**
 * Strapi v5 REST API client utility
 * Drop-in replacement for the Sanity client used in the Next.js frontend.
 *
 * Required env vars:
 *   STRAPI_URL         - e.g. http://localhost:1337
 *   STRAPI_API_TOKEN   - read-only or full-access API token from Strapi admin
 */

const STRAPI_URL = (process.env.STRAPI_URL || 'https://strapi.nursingeducationcongress.com').replace(/\/$/, '');
const STRAPI_API_TOKEN = process.env.STRAPI_API_TOKEN || 'd5e14a6a5155597832517b30f19a21a85a7953591bf25c608a631a2f03f5b31f07bc11ac10012e91bb99d5587050944c0a1a4feb07b403620d81f73acdaf36eb11531e5e654c6de445e659e8e0a795cd16336f8e90b877bb7c0ca0340b436f0888ca6e592b02c46648b1f78086d710f5dda121a9e3dc0b88fd79ebf2f025031c';
const R2_PUBLIC_URL = (process.env.NEXT_PUBLIC_R2_PUBLIC_URL || 'https://pub-2d206bef5a0d4d438026d8b13c2e8118.r2.dev').replace(/\/$/, '');
const R2_ACCOUNT_ID = process.env.NEXT_PUBLIC_R2_ACCOUNT_ID || '00181898337e62dc93e878f5868900e5';
const R2_BUCKET_NAME = process.env.NEXT_PUBLIC_R2_BUCKET_NAME || 'nursing-congress';

function authHeaders(): HeadersInit {
  return {
    'Authorization': `Bearer ${STRAPI_API_TOKEN}`,
    'Content-Type': 'application/json',
  };
}

/**
 * GET a Strapi endpoint.
 * @param path  - e.g. 'speakers' or 'site-setting'
 * @param params - flat key=value pairs appended as query params
 *                 (supports Strapi's bracket notation keys like 'filters[isActive][$eq]')
 */
export async function strapiGet<T = any>(
  path: string,
  params?: Record<string, string | number | boolean>
): Promise<T> {
  const url = new URL(`${STRAPI_URL}/api/${path}`);

  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      url.searchParams.set(key, String(value));
    });
  }

  const res = await fetch(url.toString(), {
    headers: authHeaders(),
    next: { revalidate: 300 }, // cache for 5 minutes, revalidate in background
  });

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`Strapi GET /${path} → ${res.status}: ${body}`);
  }

  return res.json();
}

/**
 * POST to a Strapi collection endpoint to create a document.
 * Wraps payload in { data: ... } as required by Strapi v5.
 */
export async function strapiPost<T = any>(path: string, data: unknown): Promise<T> {
  const res = await fetch(`${STRAPI_URL}/api/${path}`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({ data }),
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(`Strapi POST /${path} → ${res.status}: ${JSON.stringify(body)}`);
  }

  return res.json();
}

/**
 * PUT to a Strapi single-type or collection document.
 * Wraps payload in { data: ... } as required by Strapi v5.
 */
export async function strapiPut<T = any>(path: string, data: unknown): Promise<T> {
  const res = await fetch(`${STRAPI_URL}/api/${path}`, {
    method: 'PUT',
    headers: authHeaders(),
    body: JSON.stringify({ data }),
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(`Strapi PUT /${path} → ${res.status}: ${JSON.stringify(body)}`);
  }

  return res.json();
}

/**
 * Upload a raw Buffer/Uint8Array to Strapi's media library from server-side code.
 * Used for uploading generated PDFs after payment completion.
 * Returns the uploaded file object (with `id`, `url`, etc.).
 */
export async function strapiUploadBuffer(
  buffer: Buffer | Uint8Array,
  filename: string,
  mimeType = 'application/pdf',
  refId?: string,       // documentId of the related record
  ref?: string,         // e.g. 'api::conference-registration.conference-registration'
  field?: string        // e.g. 'pdfReceipt'
): Promise<any> {
  const boundary = `----FormBoundary${Date.now()}`;
  const CRLF = '\r\n';

  const headerPart =
    `--${boundary}${CRLF}` +
    `Content-Disposition: form-data; name="files"; filename="${filename}"${CRLF}` +
    `Content-Type: ${mimeType}${CRLF}${CRLF}`;

  const parts: Buffer[] = [
    Buffer.from(headerPart),
    Buffer.from(buffer),
    Buffer.from(`${CRLF}`),
  ];

  // Optionally link to a Strapi record directly on upload
  if (refId && ref && field) {
    parts.push(Buffer.from(
      `--${boundary}${CRLF}` +
      `Content-Disposition: form-data; name="refId"${CRLF}${CRLF}${refId}${CRLF}` +
      `--${boundary}${CRLF}` +
      `Content-Disposition: form-data; name="ref"${CRLF}${CRLF}${ref}${CRLF}` +
      `--${boundary}${CRLF}` +
      `Content-Disposition: form-data; name="field"${CRLF}${CRLF}${field}${CRLF}`
    ));
  }

  parts.push(Buffer.from(`--${boundary}--${CRLF}`));
  const body = Buffer.concat(parts);

  const res = await fetch(`${STRAPI_URL}/api/upload`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${STRAPI_API_TOKEN}`,
      'Content-Type': `multipart/form-data; boundary=${boundary}`,
      'Content-Length': body.length.toString(),
    },
    body,
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Strapi upload failed → ${res.status}: ${text}`);
  }

  const result = await res.json();
  return Array.isArray(result) ? result[0] : result;
}

/**
 * Upload a file to Strapi's media library.
 * Returns the uploaded file object (with `id`, `url`, etc.).
 */
export async function strapiUpload(
  file: File,
  options?: { filename?: string }
): Promise<any> {
  const formData = new FormData();
  const fileName = options?.filename || file.name;
  formData.append('files', file, fileName);

  const res = await fetch(`${STRAPI_URL}/api/upload`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${STRAPI_API_TOKEN}`,
      // Do NOT set Content-Type here — browser sets it with the boundary
    },
    body: formData,
  });

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`Strapi upload failed → ${res.status}: ${body}`);
  }

  const result = await res.json();
  return Array.isArray(result) ? result[0] : result;
}

/**
 * Unwrap a Strapi v5 single-type response.
 * Strapi v5: { data: { id, documentId, ...fields } }
 */
export function unwrapSingle<T = any>(response: any): T | null {
  if (!response?.data) return null;
  return response.data as T;
}

/**
 * Unwrap a Strapi v5 collection response.
 * Strapi v5: { data: [...], meta: { pagination } }
 */
export function unwrapList<T = any>(response: any): T[] {
  if (!response?.data) return [];
  return response.data as T[];
}

/**
 * Replace a private R2 storage URL with the public R2.dev URL.
 * Private: https://{accountId}.r2.cloudflarestorage.com/{bucket}/file.ext
 * Public:  https://pub-xxx.r2.dev/file.ext
 */
function fixR2Url(url: string): string {
  if (!url) return url;
  // Strip ?updatedAt=... query param Strapi v5 appends
  const clean = url.split('?')[0];
  // Replace private storage URL with public URL if configured
  if (R2_ACCOUNT_ID && R2_BUCKET_NAME && R2_PUBLIC_URL) {
    const privateBase = `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com/${R2_BUCKET_NAME}`;
    if (clean.startsWith(privateBase)) {
      return clean.replace(privateBase, R2_PUBLIC_URL);
    }
  }
  return clean;
}

/**
 * Get the public URL from a Strapi media field.
 * Handles both direct URL (R2) and relative paths.
 */
export function mediaUrl(field: any): string | null {
  if (!field) return null;
  if (typeof field === 'string') return fixR2Url(field);
  const url = field.url || field.formats?.large?.url || null;
  if (!url) return null;
  // If already absolute, fix any private R2 URLs and return
  if (url.startsWith('http')) return fixR2Url(url);
  // Otherwise prefix with Strapi base URL (local uploads)
  return `${STRAPI_URL}${url}`;
}
