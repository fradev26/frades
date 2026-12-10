import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";

const rpc = vi.fn();
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { rpc: (...args: unknown[]) => rpc(...args) },
}));

import { useDriverUtilization } from "./useDriverUtilization";

describe("useDriverUtilization", () => {
  beforeEach(() => {
    rpc.mockReset();
    rpc.mockResolvedValue({ data: [], error: null });
  });

  it("does not refetch when callers pass a fresh Date on every render", async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: 30_000 } } });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );

    // Same calendar day, different milliseconds, like `new Date()` in a render.
    const { result, rerender } = renderHook(
      ({ end }: { end: Date }) => useDriverUtilization({ startDate: new Date("2026-12-01T10:00:00Z"), endDate: end }),
      { wrapper, initialProps: { end: new Date("2026-12-10T10:00:00.000Z") } },
    );
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    rerender({ end: new Date("2026-12-10T10:00:00.250Z") });
    rerender({ end: new Date("2026-12-10T10:00:01.500Z") });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(rpc).toHaveBeenCalledTimes(1);
    expect(rpc).toHaveBeenCalledWith("get_driver_utilization", {
      p_start_date: "2026-12-01",
      p_end_date: "2026-12-10",
    });
  });
});
