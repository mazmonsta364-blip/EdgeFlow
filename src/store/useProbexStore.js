import { create } from "zustand";

export const useProbexStore = create((set, get) => ({
  markets: [],
  quotes: {},
  edgemarks: {},
  feeds: {
    polymarket: "initializing",
    kalshi: "initializing",
    dataFreshnessSeconds: 0,
  },
  ui: {
    lastSync: null,
  },
  portfolio: {
    openPositions: [],
    pnlToday: 0,
    winRate30d: 0,
    cashBalance: 0,
  },
  alerts: [],

  setMarkets: (markets) => set({ markets }),
  setEdgeMark: (id, result) => set((state) => ({ edgemarks: { ...state.edgemarks, [id]: result } })),
  setQuotes: (quotes) => set({ quotes: { ...get().quotes, ...quotes } }),
  setFeedStatus: (feed, status) => set((state) => ({ feeds: { ...state.feeds, [feed]: status } })),
  setDataFreshness: (seconds) => set((state) => ({ feeds: { ...state.feeds, dataFreshnessSeconds: seconds } })),
  setLastSync: () => set((state) => ({ ui: { ...state.ui, lastSync: Date.now() } })),
  addAlert: (alert) => set((state) => ({ alerts: [...state.alerts, alert] })),
  setPortfolio: (portfolio) => set({ portfolio }),
}));
