# @zhenbei/unilibs-react-runtime

React session and access ports, policies, route metadata, preference subscriptions,
logging, plugins and feedback. React is the only framework peer.

- Inject the session through `SessionPortProvider`. Use `createLocalStorageSessionStore` with a host-owned key prefix.
- `usePreferences(store)` reads a store with `subscribe`, `getSnapshot` and `getServerSnapshot`.
  Supply stable snapshots and a subscription cleanup function.
- Register error reporting with `setFeedbackInstances`. Ant Design hosts can mount `FeedbackBridge`
  from `@zhenbei/unilibs-antd-ui` inside their Ant Design App instead.
- To enable telemetry, supply the web-vitals module to `initWebVitals(port)` or
  `reportWebVitals(port, listener)`. Other consumers need no web-vitals dependency.

See [TanStack integrations](../tanstack-kit/) for route guards and Query,
and [Console Kit](../console-kit/) for layout and theme persistence.
