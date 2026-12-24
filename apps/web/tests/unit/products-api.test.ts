import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchProductPage } from "@/lib/products-api";
import type { ProductPageDto } from "@/lib/product-page";

const dto: ProductPageDto = {
  product: { id: "p1", name: "Flask", description: "Steel", images: [], specifications: [] },
  offers: [],
  selectedOfferId: null,
};

function stubFetch(status: number, body?: unknown) {
  const fetchMock = vi.fn(async () => new Response(body ? JSON.stringify(body) : null, { status }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

afterEach(() => vi.unstubAllGlobals());

describe("fetchProductPage", () => {
  it("returns the parsed page on 200", async () => {
    const fetchMock = stubFetch(200, dto);
    expect(await fetchProductPage("p1")).toEqual(dto);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toMatch(/\/products\/p1$/);
    expect(init.cache).toBe("no-store");
  });

  it("returns null on 404", async () => {
    stubFetch(404);
    expect(await fetchProductPage("nope")).toBeNull();
  });

  it("throws on any other failure", async () => {
    stubFetch(500);
    await expect(fetchProductPage("p1")).rejects.toThrow();
  });
});
