import * as React from "react"

const MOBILE_BREAKPOINT = 768

function subscribe(onChange: () => void) {
  const mql = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`)
  mql.addEventListener("change", onChange)
  return () => mql.removeEventListener("change", onChange)
}

function getSnapshot() {
  return window.innerWidth < MOBILE_BREAKPOINT
}

function getServerSnapshot() {
  // SSR / pre-hydration: desktop layout (matches the previous effect-based
  // behaviour, where the first render always saw `undefined` → false).
  return false
}

export function useIsMobile() {
  // useSyncExternalStore replaces the old useState + effect pair: no state,
  // no effect, hydration-safe, and the snapshot updates on media changes.
  return React.useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}
