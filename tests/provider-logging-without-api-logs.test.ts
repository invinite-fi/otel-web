import { logs } from "@opentelemetry/api";
import { LoggerProvider } from "@opentelemetry/sdk-logs";
import { describe, expect, it, vi } from "vitest";

import { initialize } from "../src/provider";
import { collectorUrl } from "./test-utils";

// @opentelemetry/api-logs is unusable, as when a bundler stubs the missing
// optional peer. A factory that throws would fail inside vitest's browser
// mocker rather than in the page, so registering throws instead.
const { setGlobalLoggerProvider } = vi.hoisted(() => ({
  setGlobalLoggerProvider: vi.fn(() => {
    throw new Error("@opentelemetry/api-logs is not installed");
  }),
}));
vi.mock("@opentelemetry/api-logs", () => ({
  logs: { setGlobalLoggerProvider },
}));

describe("initialize with enableLogging when @opentelemetry/api-logs is unusable", () => {
  it("registers the logger provider with @opentelemetry/api", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    const teardown = initialize({
      collectorUrl: collectorUrl(),
      serviceName: "test-logging-without-api-logs",
      enableLogging: true,
      headers: {},
    });

    await vi.waitFor(() => expect(setGlobalLoggerProvider).toHaveBeenCalled());
    await new Promise((r) => setTimeout(r, 0));

    expect(logs.getLoggerProvider()).toBeInstanceOf(LoggerProvider);
    expect(warn).not.toHaveBeenCalled();

    teardown();
    warn.mockRestore();
  });
});
