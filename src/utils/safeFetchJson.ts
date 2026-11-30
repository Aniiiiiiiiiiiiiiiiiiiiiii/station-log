export async function safeFetchJson<T>(
  input: RequestInfo | URL,
  init?: RequestInit,
): Promise<{ ok: boolean; status: number; data: T | null; rawError?: string }> {
  const response = await fetch(input, init);
  const text = await response.text();
  if (!text) {
    return {
      ok: response.ok,
      status: response.status,
      data: null,
      rawError: `Empty response (${response.status})`,
    };
  }
  try {
    const parsed = JSON.parse(text) as T;
    return { ok: response.ok, status: response.status, data: parsed };
  } catch {
    return {
      ok: false,
      status: response.status,
      data: null,
      rawError: `Unexpected server response (${response.status}). Please retry.`,
    };
  }
}
