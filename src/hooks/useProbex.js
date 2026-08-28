import { useProbexStore } from "../store/useProbexStore";

export function useProbexStoreHook(selector) {
  return useProbexStore(selector);
}

export function useMarkets() {
  return useProbexStore((state) => state.markets);
}

export function useQuotes() {
  return useProbexStore((state) => state.quotes);
}

export function useAllEdgeMarks() {
  return useProbexStore((state) => state.edgemarks);
}

export function useFeedStatus() {
  return useProbexStore((state) => state.feeds);
}

export function useIsLoading() {
  return useProbexStore((state) => state.markets.length === 0);
}

export function useAlertCounts() {
  return useProbexStore((state) => {
    const alerts = state.alerts ?? [];
    const urgent = alerts.filter((alert) => alert.priority === "urgent").length;
    const unread = alerts.filter((alert) => !alert.read).length;
    return { urgent, unread };
  });
}

export { useProbexStore };
