import { afterEach, describe, expect, it, vi } from "vitest";

function jwt(payload: Record<string, unknown>) {
  const encode = (value: object) => btoa(JSON.stringify(value)).replace(/=+$/, "");
  return `${encode({ alg: "HS256", typ: "JWT" })}.${encode(payload)}.signature`;
}

async function loadWithApiUrl(url: string) {
  vi.resetModules();
  vi.stubEnv("VITE_SUPABASE_URL", url);
  return import("@/lib/supabaseAuthApi");
}

describe("Supabase session storage lookup", () => {
  afterEach(() => {
    localStorage.clear();
    vi.unstubAllEnvs();
  });

  // supabase-js names the key after the first hostname label, which may contain dashes.
  it.each([
    ["http://127.0.0.1:56321", "sb-127-auth-token"],
    ["http://docker-proxmox.home.lab:56321", "sb-docker-proxmox-auth-token"],
    ["https://reloops-api.example.com", "sb-reloops-api-auth-token"],
  ])("finds the session supabase-js stored for %s", async (url, key) => {
    const { getSupabaseSessionFromStorage, clearSupabaseAuthStorage } = await loadWithApiUrl(url);
    const access_token = jwt({ iss: `${url}/auth/v1`, role: "authenticated" });
    localStorage.setItem(key, JSON.stringify({ access_token, refresh_token: "refresh" }));
    localStorage.setItem(`${key}-code-verifier`, "verifier");

    expect(getSupabaseSessionFromStorage()?.access_token).toBe(access_token);
    clearSupabaseAuthStorage();
    expect(localStorage.getItem(key)).toBeNull();
  });
});
