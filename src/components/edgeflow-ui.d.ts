declare module "@/components/edgeflow-ui" {
  import type { ReactNode } from "react";

  export function Panel(props: { title: ReactNode; eyebrow?: ReactNode; action?: ReactNode; children: ReactNode; className?: string }): ReactNode;
  export function Metric(props: { label: ReactNode; value: ReactNode; tone?: "slate" | "green" | "amber" | "red" | "blue" | string }): ReactNode;
  export function StatusPill(props: { value: ReactNode }): ReactNode;
  export function EmptyState(props: { title?: string; detail?: string }): ReactNode;
  export function PrimaryButton(props: { children: ReactNode; onClick?: () => void; disabled?: boolean; type?: "button" | "submit" | "reset" }): ReactNode;
  export function SecondaryButton(props: { children: ReactNode; onClick?: () => void; disabled?: boolean; type?: "button" | "submit" | "reset" }): ReactNode;
  export function Field(props: { label: string; value: string; onChange: (value: string) => void; type?: string; placeholder?: string }): ReactNode;
  export function useApiResource<T = any>(url: string, options?: { enabled?: boolean }): { data: T | null; loading: boolean; error: string | null; refresh: () => Promise<T | null> };
  export function formatMoney(value: unknown): string;
  export function formatPct(value: unknown): string;
}
