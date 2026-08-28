"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import CheckInModal from "@/components/mental-edge/CheckInModal";

export function ExecutionConfirmWithCheckIn({
  signalId,
  onConfirm,
  children,
  className,
  style,
  disabled,
}: {
  signalId: string;
  onConfirm: () => Promise<void>;
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  disabled?: boolean;
}) {
  const [showCheckIn, setShowCheckIn] = useState(false);
  const [executing, setExecuting] = useState(false);

  async function proceed() {
    if (executing) return;
    setExecuting(true);
    try {
      await onConfirm();
    } finally {
      setExecuting(false);
    }
  }

  async function handleCheckInSubmit(data: Record<string, unknown>) {
    await fetch("/api/mental-edge/check-in", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...data, type: "PRE_TRADE", signalId }),
    });
    setShowCheckIn(false);
    await proceed();
  }

  return (
    <>
      <button
        type="button"
        className={className}
        style={style}
        onClick={() => setShowCheckIn(true)}
        disabled={disabled || executing}
      >
        {children}
      </button>
      {showCheckIn ? (
        <CheckInModal
          type="PRE_TRADE"
          signalId={signalId}
          onSubmit={handleCheckInSubmit}
          onDismiss={async () => {
            setShowCheckIn(false);
            await proceed();
          }}
        />
      ) : null}
    </>
  );
}

export function usePostTradeCheckIn(
  tradeExecutionIdOrOptions: string | null | { signalId?: string | null },
  tradeStatus?: string | null,
) {
  const [show, setShow] = useState(false);
  const [triggeredExecutionId, setTriggeredExecutionId] = useState<string | null>(null);

  const watchedExecutionId = typeof tradeExecutionIdOrOptions === "string" || tradeExecutionIdOrOptions === null
    ? tradeExecutionIdOrOptions
    : triggeredExecutionId;
  const watchedStatus = typeof tradeExecutionIdOrOptions === "string" || tradeExecutionIdOrOptions === null
    ? tradeStatus
    : triggeredExecutionId
      ? "CLOSED"
      : null;

  useEffect(() => {
    if (watchedStatus === "FILLED" || watchedStatus === "CLOSED" || watchedStatus === "CLOSED_WIN" || watchedStatus === "CLOSED_LOSS") {
      const timer = window.setTimeout(() => setShow(true), 1500);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [watchedStatus]);

  function trigger(payload: { executionId?: string | null; tradeExecutionId?: string | null }) {
    setTriggeredExecutionId(payload.executionId ?? payload.tradeExecutionId ?? null);
    setShow(true);
  }

  async function handleSubmit(data: Record<string, unknown>) {
    await fetch("/api/mental-edge/check-in", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...data, type: "POST_TRADE", tradeExecutionId: watchedExecutionId }),
    });
    setShow(false);
  }

  return {
    show,
    trigger,
    modal: show && watchedExecutionId ? (
      <CheckInModal
        type="POST_TRADE"
        tradeExecutionId={watchedExecutionId}
        onSubmit={handleSubmit}
        onDismiss={() => setShow(false)}
      />
    ) : null,
  };
}
