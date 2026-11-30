"use client";

import { useEffect, useState } from "react";

import { createClient } from "@/lib/supabase/client";

const cache = new Map<string, { url: string; expires: number }>();
const inflight = new Map<string, Promise<string | null>>();

export async function getSignedUrl(path: string, download?: string | boolean): Promise<string | null> {
  const key = `${path}|${download ?? ""}`;
  const hit = cache.get(key);
  if (hit && hit.expires > Date.now()) return hit.url;
  if (inflight.has(key)) return inflight.get(key)!;
  const p = (async () => {
    const { data } = await createClient()
      .storage.from("attachments")
      .createSignedUrl(path, 3600, download ? { download } : undefined);
    if (data?.signedUrl) cache.set(key, { url: data.signedUrl, expires: Date.now() + 55 * 60 * 1000 });
    inflight.delete(key);
    return data?.signedUrl ?? null;
  })();
  inflight.set(key, p);
  return p;
}

export function useSignedUrl(path: string | null | undefined) {
  const [url, setUrl] = useState<string | null>(() => {
    if (!path) return null;
    const hit = cache.get(`${path}|`);
    return hit && hit.expires > Date.now() ? hit.url : null;
  });
  useEffect(() => {
    let alive = true;
    if (path) getSignedUrl(path).then((u) => alive && setUrl(u));
    return () => {
      alive = false;
    };
  }, [path]);
  return url;
}
