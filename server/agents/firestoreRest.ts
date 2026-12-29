import fs from 'fs';
import path from 'path';

interface FirebaseClientConfig {
  projectId: string;
  apiKey: string;
  firestoreDatabaseId: string;
}

let cachedConfig: FirebaseClientConfig | null = null;

function getFirestoreBaseUrl(): string {
  if (!cachedConfig) {
    const raw = fs.readFileSync(path.resolve(process.cwd(), 'firebase-applet-config.json'), 'utf8');
    cachedConfig = JSON.parse(raw) as FirebaseClientConfig;
  }
  return `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(cachedConfig.projectId)}/databases/${encodeURIComponent(cachedConfig.firestoreDatabaseId)}/documents`;
}

type FirestoreValue =
  | { stringValue: string }
  | { integerValue: string }
  | { doubleValue: number }
  | { booleanValue: boolean }
  | { nullValue: null }
  | { timestampValue: string }
  | { arrayValue: { values?: FirestoreValue[] } }
  | { mapValue: { fields?: Record<string, FirestoreValue> } };

function decodeFirestoreValue(val: FirestoreValue | undefined): unknown {
  if (!val || typeof val !== 'object') return undefined;
  if ('stringValue' in val) return val.stringValue;
  if ('integerValue' in val) return Number(val.integerValue);
  if ('doubleValue' in val) return val.doubleValue;
  if ('booleanValue' in val) return val.booleanValue;
  if ('nullValue' in val) return null;
  if ('timestampValue' in val) return val.timestampValue;
  if ('arrayValue' in val) {
    return (val.arrayValue.values || []).map((item) => decodeFirestoreValue(item));
  }
  if ('mapValue' in val) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val.mapValue.fields || {})) {
      out[k] = decodeFirestoreValue(v);
    }
    return out;
  }
  return undefined;
}

function encodeFirestoreValue(val: unknown): FirestoreValue {
  if (val === null || val === undefined) return { nullValue: null };
  if (typeof val === 'string') return { stringValue: val };
  if (typeof val === 'boolean') return { booleanValue: val };
  if (typeof val === 'number') {
    return Number.isInteger(val) ? { integerValue: String(val) } : { doubleValue: val };
  }
  if (Array.isArray(val)) {
    return { arrayValue: { values: val.map((item) => encodeFirestoreValue(item)) } };
  }
  if (typeof val === 'object') {
    const fields: Record<string, FirestoreValue> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      if (v !== undefined) {
        fields[k] = encodeFirestoreValue(v);
      }
    }
    return { mapValue: { fields } };
  }
  return { stringValue: String(val) };
}

function decodeDocument(doc: { name?: string; fields?: Record<string, FirestoreValue> }): Record<string, unknown> {
  const id = doc.name ? doc.name.split('/').pop() || '' : '';
  const out: Record<string, unknown> = { id };
  for (const [k, v] of Object.entries(doc.fields || {})) {
    out[k] = decodeFirestoreValue(v);
  }
  return out;
}

export async function getFirestoreDoc(
  collection: string,
  docId: string,
  idToken: string,
): Promise<Record<string, unknown> | null> {
  const url = `${getFirestoreBaseUrl()}/${encodeURIComponent(collection)}/${encodeURIComponent(docId)}`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${idToken}` },
  });
  if (res.status === 404) return null;
  if (!res.ok) {
    throw new Error(`FIRESTORE_GET_${res.status}`);
  }
  const doc = (await res.json()) as { name?: string; fields?: Record<string, FirestoreValue> };
  return decodeDocument(doc);
}

export async function queryFirestoreByField(
  collection: string,
  fieldPath: string,
  value: string,
  idToken: string,
  limit = 25,
): Promise<Array<Record<string, unknown>>> {
  const url = `${getFirestoreBaseUrl()}:runQuery`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId: collection }],
        where: {
          fieldFilter: {
            field: { fieldPath },
            op: 'EQUAL',
            value: { stringValue: value },
          },
        },
        limit,
      },
    }),
  });
  if (!res.ok) {
    throw new Error(`FIRESTORE_QUERY_${res.status}`);
  }
  const rows = (await res.json()) as Array<{ document?: { name?: string; fields?: Record<string, FirestoreValue> } }>;
  const docs: Array<Record<string, unknown>> = [];
  for (const row of rows) {
    if (row.document) {
      docs.push(decodeDocument(row.document));
    }
  }
  return docs;
}

export async function createFirestoreDoc(
  collection: string,
  docId: string,
  data: Record<string, unknown>,
  idToken: string,
): Promise<Record<string, unknown>> {
  const url = `${getFirestoreBaseUrl()}/${encodeURIComponent(collection)}?documentId=${encodeURIComponent(docId)}`;
  const fields: Record<string, FirestoreValue> = {};
  for (const [k, v] of Object.entries(data)) {
    if (v !== undefined) {
      fields[k] = encodeFirestoreValue(v);
    }
  }
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({ fields }),
  });
  if (!res.ok) {
    throw new Error(`FIRESTORE_CREATE_${res.status}`);
  }
  const doc = (await res.json()) as { name?: string; fields?: Record<string, FirestoreValue> };
  return decodeDocument(doc);
}

export async function upsertFirestoreDoc(
  collection: string,
  docId: string,
  data: Record<string, unknown>,
  bearerToken: string,
): Promise<Record<string, unknown>> {
  const url = `${getFirestoreBaseUrl()}/${encodeURIComponent(collection)}/${encodeURIComponent(docId)}`;
  const fields: Record<string, FirestoreValue> = {};
  for (const [k, v] of Object.entries(data)) {
    if (v !== undefined) {
      fields[k] = encodeFirestoreValue(v);
    }
  }
  const res = await fetch(url, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${bearerToken}`,
    },
    body: JSON.stringify({ fields }),
  });
  if (!res.ok) {
    throw new Error(`FIRESTORE_UPSERT_${res.status}`);
  }
  const doc = (await res.json()) as { name?: string; fields?: Record<string, FirestoreValue> };
  return decodeDocument(doc);
}

export async function listFirestoreDocs(
  collection: string,
  bearerToken: string,
  pageSize = 50,
): Promise<Array<Record<string, unknown>>> {
  const safeSize = Math.max(1, Math.min(100, pageSize));
  const url = `${getFirestoreBaseUrl()}/${encodeURIComponent(collection)}?pageSize=${safeSize}`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${bearerToken}` },
  });
  if (res.status === 404) return [];
  if (!res.ok) {
    throw new Error(`FIRESTORE_LIST_${res.status}`);
  }
  const payload = (await res.json()) as {
    documents?: Array<{ name?: string; fields?: Record<string, FirestoreValue> }>;
  };
  return (payload.documents || []).map(decodeDocument);
}

let cachedMetadataToken: { token: string; expiresAt: number } | null = null;

/**
 * Resolves a bearer token for Admin Ops Firestore calls:
 * 1) Uses the verified owner Firebase ID token when invoked from /admin.
 * 2) Falls back to Cloud Run GCE metadata server ADC token when invoked via Cloud Scheduler (`x-scheduler-secret`).
 */
export async function resolveAdminFirestoreToken(verifiedUserToken?: string | null): Promise<string | null> {
  if (verifiedUserToken) return verifiedUserToken;
  if (cachedMetadataToken && cachedMetadataToken.expiresAt > Date.now() + 60_000) {
    return cachedMetadataToken.token;
  }
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1500);
    const res = await fetch(
      'http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token',
      {
        headers: { 'Metadata-Flavor': 'Google' },
        signal: controller.signal,
      },
    );
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = (await res.json()) as { access_token?: string; expires_in?: number };
    if (!data.access_token) return null;
    cachedMetadataToken = {
      token: data.access_token,
      expiresAt: Date.now() + (data.expires_in ?? 300) * 1000,
    };
    return data.access_token;
  } catch {
    return null;
  }
}
