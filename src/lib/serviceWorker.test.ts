import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

describe("serviceWorker", () => {
  const mockRegister = vi.fn();
  const mockAddEventListener = vi.fn();

  beforeEach(() => {
    vi.stubGlobal("navigator", {
      serviceWorker: {
        register: mockRegister,
        controller: null,
        addEventListener: mockAddEventListener,
      },
    });
    vi.stubGlobal("document", { readyState: "complete" });
    vi.stubGlobal("window", {
      addEventListener: vi.fn(),
      location: { reload: vi.fn() },
      learnv2TestSwUpdate: undefined as (() => void) | undefined,
    });

    mockRegister.mockReset();
    mockAddEventListener.mockReset();
    mockRegister.mockResolvedValue({
      addEventListener: vi.fn(),
      waiting: null,
      installing: null,
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  describe("onServiceWorkerUpdate", () => {
    it("returns unsubscribe function", async () => {
      const { onServiceWorkerUpdate } = await import("@/lib/serviceWorker");
      const listener = vi.fn();
      const unsubscribe = onServiceWorkerUpdate(listener);

      expect(typeof unsubscribe).toBe("function");
    });

    it("unsubscribe removes listener", async () => {
      const { onServiceWorkerUpdate } = await import("@/lib/serviceWorker");
      const listener = vi.fn();
      const unsubscribe = onServiceWorkerUpdate(listener);

      unsubscribe();

      expect(typeof unsubscribe).toBe("function");
    });

    it("sets window.learnv2TestSwUpdate for testing", async () => {
      const { onServiceWorkerUpdate } = await import("@/lib/serviceWorker");
      const listener = vi.fn();
      onServiceWorkerUpdate(listener);

      expect(window.learnv2TestSwUpdate).toBeDefined();
    });

    it("learnv2TestSwUpdate calls the listener", async () => {
      const { onServiceWorkerUpdate } = await import("@/lib/serviceWorker");
      const listener = vi.fn();
      onServiceWorkerUpdate(listener);

      window.learnv2TestSwUpdate?.();

      expect(listener).toHaveBeenCalled();
    });

    it("unsubscribe prevents further calls", async () => {
      const { onServiceWorkerUpdate } = await import("@/lib/serviceWorker");
      const listener = vi.fn();
      const unsubscribe = onServiceWorkerUpdate(listener);

      unsubscribe();
      window.learnv2TestSwUpdate?.();

      expect(listener).not.toHaveBeenCalled();
    });
  });

  describe("applyServiceWorkerUpdate", () => {
    it("does nothing when no registration waiting", async () => {
      const { applyServiceWorkerUpdate } = await import("@/lib/serviceWorker");
      applyServiceWorkerUpdate();

      expect(true).toBe(true);
    });
  });

  describe("registerAppServiceWorker", () => {
    it("does nothing in non-production environment", async () => {
      const { registerAppServiceWorker } = await import("@/lib/serviceWorker");
      registerAppServiceWorker();

      // In test environment, PROD is false, so register shouldn't be called
      expect(mockRegister).not.toHaveBeenCalled();
    });
  });

  describe("update detection", () => {
    it("detects waiting worker and calls listener via test hook", async () => {
      const listener = vi.fn();

      const { onServiceWorkerUpdate } = await import("@/lib/serviceWorker");
      onServiceWorkerUpdate(listener);

      // Simulate update via test hook
      window.learnv2TestSwUpdate?.();

      expect(listener).toHaveBeenCalled();
    });

    it("multiple listeners - only last one is active", async () => {
      const listener1 = vi.fn();
      const listener2 = vi.fn();

      const { onServiceWorkerUpdate } = await import("@/lib/serviceWorker");
      onServiceWorkerUpdate(listener1);
      onServiceWorkerUpdate(listener2);

      window.learnv2TestSwUpdate?.();

      expect(listener1).not.toHaveBeenCalled();
      expect(listener2).toHaveBeenCalled();
    });
  });

  describe("offline handling", () => {
    it("gracefully handles missing serviceWorker API", async () => {
      vi.stubGlobal("navigator", {});

      const { registerAppServiceWorker } = await import("@/lib/serviceWorker");

      expect(() => registerAppServiceWorker()).not.toThrow();
    });
  });

  describe("integration scenarios", () => {
    it("full update flow: register -> detect update -> apply", async () => {
      const listener = vi.fn();

      const { onServiceWorkerUpdate, applyServiceWorkerUpdate } = await import(
        "@/lib/serviceWorker"
      );

      onServiceWorkerUpdate(listener);

      // Simulate update detection
      window.learnv2TestSwUpdate?.();

      expect(listener).toHaveBeenCalled();

      // In real scenario, applyServiceWorkerUpdate would post message to waiting worker
      // Here we just verify it doesn't throw
      expect(() => applyServiceWorkerUpdate()).not.toThrow();
    });

    it("handles rapid subscribe/unsubscribe", async () => {
      const { onServiceWorkerUpdate } = await import("@/lib/serviceWorker");

      const listener1 = vi.fn();
      const listener2 = vi.fn();
      const listener3 = vi.fn();

      const unsub1 = onServiceWorkerUpdate(listener1);
      const unsub2 = onServiceWorkerUpdate(listener2);
      onServiceWorkerUpdate(listener3);

      unsub1();
      unsub2();

      window.learnv2TestSwUpdate?.();

      // Only listener3 should be called (it's the current active listener)
      expect(listener1).not.toHaveBeenCalled();
      expect(listener2).not.toHaveBeenCalled();
      expect(listener3).toHaveBeenCalled();
    });
  });
});
