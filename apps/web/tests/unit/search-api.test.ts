import { describe, expect, it, vi } from "vitest";
import { fetchSearch, SearchUnavailableError } from "@/lib/search-api";

const body = { query: "चाय", total: 0, results: [], suggestions: [] };

describe("fetchSearch", () => {
  it("calls the search endpoint with the encoded term and an abort signal", async () => {
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify(body), { status: 200 }));
    expect(await fetchSearch("चाय tea", fetchImpl as unknown as typeof fetch)).toEqual(body);
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toContain(`/search?q=${encodeURIComponent("चाय tea")}`);
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });

  it("rejects with SearchUnavailableError when the fetch aborts (AC7)", async () => {
    const abortingFetch = async () => {
      throw new DOMException("timed out", "TimeoutError");
    };
    await expect(fetchSearch("चाय", abortingFetch as unknown as typeof fetch)).rejects.toBeInstanceOf(
      SearchUnavailableError,
    );
  });

  it("rejects with SearchUnavailableError on a non-2xx response", async () => {
    const failing = async () => new Response("no", { status: 500 });
    await expect(fetchSearch("चाय", failing as unknown as typeof fetch)).rejects.toBeInstanceOf(SearchUnavailableError);
  });
});
