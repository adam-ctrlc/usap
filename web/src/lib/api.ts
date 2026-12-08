import { API_V1 } from "./config";
import type { Stats } from "./socket-events";

async function get<T>(path: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(`${API_V1}${path}`, { signal, cache: "no-store" });
  if (!res.ok) throw new Error(`GET ${path} failed: ${res.status}`);
  return res.json() as Promise<T>;
}

export const api = {
  stats: (signal?: AbortSignal) => get<Stats>("/stats", signal),
  trendingInterests: (signal?: AbortSignal) =>
    get<{ interests: { interest: string; count: number }[] }>("/interests/trending", signal),
};
