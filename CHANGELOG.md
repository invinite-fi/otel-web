# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added

- `enableLogging` registers its logger provider with the logs API in `@opentelemetry/api`, so logging needs no `@opentelemetry/api-logs`; apps that take loggers from that package still get it when it is installed

### Changed

- Logging is no longer marked experimental: OpenTelemetry's logs API and SDK are stable

### Fixed

- `initialize` works again after its teardown, as under React StrictMode and hot reload: teardown releases the OpenTelemetry globals it registered, where spans and logs went on to the torn-down providers

## [3.0.0] - 2026-12-02

### Changed

- **Breaking:** the `@opentelemetry/api` peer dependency is `^1.10.0` (was `^1.9.1`), and the OpenTelemetry packages require Node.js 22.15 or later (was 18.19 or 20.6)
- Moved to OpenTelemetry JS 3: SDK 2.10.0 → 3.1.1, logs SDK 0.221.0 → 3.1.1, exporters 0.221.0 → 0.301.2, semantic conventions 1.43.0 → 1.45.0. `@opentelemetry/sdk-trace` replaces the deprecated `sdk-trace-base` and `sdk-trace-web`
- Package metadata points to the repository's new home, `invinite-fi/otel-web`

### Fixed

- Declared the `@opentelemetry/core` dependency the provider imports its trace context propagator from: with pnpm or Yarn PnP it was not found, and elsewhere its version depended on hoisting
- `enableLogging` without the `@opentelemetry/api-logs` peer dependency logs a warning and goes on tracing, instead of leaving an unhandled promise rejection

## [2.1.3] - 2026-08-03

### Changed

- Updated OpenTelemetry dependencies: SDK 2.6.1 → 2.10.0, exporters/logs 0.214.0 → 0.221.0, semantic conventions 1.40.0 → 1.43.0
- Provider: adapted to `BatchLogRecordProcessor` options-object constructor introduced in `@opentelemetry/sdk-logs` 0.221.0

## [2.1.2] - 2026-04-17

### Changed

- Updated OpenTelemetry dependencies: SDK 2.6.0 → 2.6.1, exporters/logs 0.213.0 → 0.214.0
- Bumped `@opentelemetry/api` peer dependency range to `^1.9.1`

## [2.1.1] - 2026-03-06

### Fixed

- Provider: register `W3CTraceContextPropagator` and `StackContextManager` — without these, trace context propagation via `propagateToUrls` was non-functional
- Fetch plugin: use own span context for `traceparent` injection instead of requiring an externally-set active span
- Fetch plugin: auto-ignore OTLP collector signal paths (`/v1/traces`, `/v1/logs`, `/v1/metrics`) to prevent infinite export feedback loop

### Changed

- Updated README with `propagateToUrls` distributed tracing documentation
- Clarified that TanStack Query plugin should be used alongside the fetch plugin for distributed tracing

## [2.1.0] - 2026-03-05

### Added

- TanStack Query plugin: `ignoreQueries` option to filter queries from tracing by matching against the query hash string
- TanStack Query plugin: `ignoreMutations` option to filter mutations from tracing by matching against the mutation key
- TanStack Router plugin: `ignoreRoutes` option to filter navigations from tracing by matching against the target pathname
- Error handler plugin: `ignoreErrors` option to filter errors and unhandled rejections from tracing by matching against the error message
- Provider: `serviceVersion` option to set service version resource attribute
- Provider: `environment` option to set deployment environment name resource attribute
- Provider: `sampleRate` option for trace sampling (0-1)

## [2.0.2] - 2026-03-05

### Fixed

- Fetch plugin: use `WeakMap` for XHR metadata instead of global type augmentation
- Fetch plugin: handle XHR `timeout` and `abort` events to prevent dangling spans
- Fetch plugin: avoid injecting trace headers when URL does not match `propagateToUrls`
- TanStack Query plugin: truncate long query/mutation keys in span names and attributes

### Changed

- Updated OpenTelemetry dependencies to latest versions (sdk 2.6.0, exporters/logs 0.213.0)

## [2.0.0] - 2026-03-03

### Added

- Logging support (experimental) via `enableLogging` configuration option
- Error handler plugin for automatic `window.onerror` and unhandled rejection tracking
- SSR trace context propagation via `<meta name="traceparent">` in document-load plugin

### Changed

- **BREAKING:** Replaced `url` with `collectorUrl` — signal paths (`/v1/traces`, `/v1/logs`) are now appended automatically, following the [OTLP exporter specification](https://opentelemetry.io/docs/specs/otel/protocol/exporter/)
