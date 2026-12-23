// The demo uses only flushSync from react-dom (src/site/reveal.web.ts), so it declares that instead of adding @types/react-dom.
declare module 'react-dom' {
  export function flushSync<R>(fn: () => R): R
}
