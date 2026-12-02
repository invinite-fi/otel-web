import { describe, expect, it, vi } from "vitest";

import { initialize } from "../src/provider";
import { collectorUrl } from "./test-utils";

// Logging fails to start, as it does without the optional
// @opentelemetry/api-logs peer dependency. A factory that throws would fail
// inside vitest's browser mocker rather than in the page, so the SDK's
// constructor throws instead.
vi.mock("@opentelemetry/sdk-logs", () => ({
  LoggerProvider: class {
    constructor() {
      throw new Error("logging unavailable");
    }
  },
  BatchLogRecordProcessor: class {},
}));

describe("initialize with enableLogging when logging cannot start", () => {
  it("warns instead of leaving an unhandled rejection", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    const teardown = initialize({
      collectorUrl: collectorUrl(),
      serviceName: "test-logging-unavailable",
      enableLogging: true,
    });

    await vi.waitFor(() => expect(warn).toHaveBeenCalledOnce());
    expect(String(warn.mock.calls[0]?.[0])).toContain(
      "@opentelemetry/api-logs",
    );

    teardown();
    warn.mockRestore();
  });
});
