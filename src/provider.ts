import { context, logs, propagation, trace } from "@opentelemetry/api";
import { W3CTraceContextPropagator } from "@opentelemetry/core";
import { OTLPTraceExporter } from "@opentelemetry/exporter-trace-otlp-http";
import { resourceFromAttributes } from "@opentelemetry/resources";
import {
  BatchSpanProcessor,
  type Sampler,
  type SpanProcessor,
  StackContextManager,
  TraceIdRatioBasedSampler,
  TracerProvider,
} from "@opentelemetry/sdk-trace";
import {
  ATTR_SERVICE_NAME,
  ATTR_SERVICE_VERSION,
} from "@opentelemetry/semantic-conventions";

import { createAttributeSpanProcessor } from "./attribute-span-processor.js";
import type { OtelWebConfig } from "./config.js";

const stripTrailingSlash = (url: string) => url.replace(/\/+$/, "");

const initLogging = async (
  resource: ReturnType<typeof resourceFromAttributes>,
  collectorUrl: string,
  headers?: Record<string, string>,
) => {
  const { LoggerProvider, BatchLogRecordProcessor } =
    await import("@opentelemetry/sdk-logs");
  const { OTLPLogExporter } =
    await import("@opentelemetry/exporter-logs-otlp-http");

  const logExporter = new OTLPLogExporter({
    url: `${collectorUrl}/v1/logs`,
    headers,
  });
  const loggerProvider = new LoggerProvider({
    resource,
    processors: [new BatchLogRecordProcessor({ exporter: logExporter })],
  });
  logs.setGlobalLoggerProvider(loggerProvider);

  // @opentelemetry/api-logs, the optional peer, keeps a logs global of its
  // own; apps that take their loggers from it get the provider when it loads.
  try {
    const apiLogs = await import("@opentelemetry/api-logs");
    apiLogs.logs.setGlobalLoggerProvider(loggerProvider);
  } catch {
    // Not installed: loggers come from @opentelemetry/api.
  }

  return () => {
    loggerProvider.shutdown();
  };
};

export const initialize = (config: OtelWebConfig): (() => void) => {
  const collectorUrl = stripTrailingSlash(config.collectorUrl);

  const resourceAttributes: Record<string, string> = {
    [ATTR_SERVICE_NAME]: config.serviceName,
  };
  if (config.serviceVersion) {
    resourceAttributes[ATTR_SERVICE_VERSION] = config.serviceVersion;
  }
  if (config.environment) {
    resourceAttributes["deployment.environment.name"] = config.environment;
  }

  const resource = resourceFromAttributes(resourceAttributes);

  const exporter = new OTLPTraceExporter({
    url: `${collectorUrl}/v1/traces`,
    headers: config.headers,
  });

  const spanProcessors: SpanProcessor[] = [];
  if (config.getSpanAttributes) {
    spanProcessors.push(createAttributeSpanProcessor(config.getSpanAttributes));
  }
  spanProcessors.push(new BatchSpanProcessor({ exporter }));

  let sampler: Sampler | undefined;
  if (config.sampleRate !== undefined) {
    sampler = new TraceIdRatioBasedSampler(config.sampleRate);
  }

  const provider = new TracerProvider({
    resource,
    spanProcessors,
    sampler,
  });

  context.setGlobalContextManager(new StackContextManager().enable());
  propagation.setGlobalPropagator(new W3CTraceContextPropagator());
  trace.setGlobalTracerProvider(provider);

  const tracer = trace.getTracer(config.serviceName);

  const plugins = config.plugins ?? [];
  for (const plugin of plugins) {
    plugin.setup(tracer, { collectorUrl });
  }

  let loggingPromise: Promise<(() => void) | undefined> | undefined;
  if (config.enableLogging) {
    // The logs SDK is imported on demand: tracing goes on without logs if it
    // fails to load or start.
    loggingPromise = initLogging(resource, collectorUrl, config.headers).catch(
      (error: unknown) => {
        console.warn("@invinite/otel-web: logging did not start", error);
        return undefined;
      },
    );
  }

  return () => {
    for (const plugin of plugins) {
      plugin.teardown();
    }
    loggingPromise?.then((cleanup) => cleanup?.());
    provider.shutdown();
  };
};
