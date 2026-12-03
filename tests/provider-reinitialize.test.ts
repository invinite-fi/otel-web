import { logs, trace } from "@opentelemetry/api";
import { LoggerProvider } from "@opentelemetry/sdk-logs";
import { ATTR_SERVICE_NAME } from "@opentelemetry/semantic-conventions";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { initialize } from "../src/provider";
import {
  clearLogs,
  clearSpans,
  collectorUrl,
  getResourceAttr,
  waitForLogs,
  waitForSpans,
} from "./test-utils";

// Initialize, teardown and initialize again, as React StrictMode and hot
// reload do. Headers make the OTLP exporters use fetch, not sendBeacon.
describe("initialize after teardown", () => {
  beforeEach(async () => {
    await clearSpans();
    await clearLogs();
  });

  it("exports spans through the new provider", async () => {
    initialize({
      collectorUrl: collectorUrl(),
      serviceName: "first",
      headers: {},
    })();
    const teardown = initialize({
      collectorUrl: collectorUrl(),
      serviceName: "second",
      headers: {},
    });

    trace.getTracer("test").startSpan("after-reinitialize").end();
    teardown();

    const spans = await waitForSpans((all) =>
      all.some((s) => s.name === "after-reinitialize"),
    );
    const span = spans.find((s) => s.name === "after-reinitialize");
    expect(span).toBeDefined();
    expect(getResourceAttr(span!, ATTR_SERVICE_NAME)).toBe("second");
  });

  it("registers no logger provider when teardown comes before logging has loaded", async () => {
    const register = vi.spyOn(logs, "setGlobalLoggerProvider");

    initialize({
      collectorUrl: collectorUrl(),
      serviceName: "torn-down",
      enableLogging: true,
      headers: {},
    })();
    await vi.dynamicImportSettled();

    expect(register).not.toHaveBeenCalled();
    register.mockRestore();
  });

  it("exports logs through the new provider", async () => {
    initialize({
      collectorUrl: collectorUrl(),
      serviceName: "first",
      enableLogging: true,
      headers: {},
    })();
    const teardown = initialize({
      collectorUrl: collectorUrl(),
      serviceName: "second",
      enableLogging: true,
      headers: {},
    });

    const apiLogs = await import("@opentelemetry/api-logs");
    await vi.waitFor(() => {
      expect(logs.getLoggerProvider()).toBeInstanceOf(LoggerProvider);
      expect(apiLogs.logs.getLoggerProvider()).toBe(logs.getLoggerProvider());
    });

    logs.getLogger("test").emit({ body: "after reinitialize" });
    await (logs.getLoggerProvider() as LoggerProvider).forceFlush();
    const records = await waitForLogs((all) =>
      all.some((r) => r.body?.stringValue === "after reinitialize"),
    );
    const record = records.find(
      (r) => r.body?.stringValue === "after reinitialize",
    );
    expect(record).toBeDefined();
    expect(getResourceAttr(record!, ATTR_SERVICE_NAME)).toBe("second");

    teardown();
  });
});
