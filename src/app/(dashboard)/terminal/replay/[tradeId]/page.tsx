import { TradeReplayPanel } from "@/components/terminal/TradeReplayPanel";

export default async function ReplayPage({
  params,
}: {
  params: Promise<{ tradeId: string }>;
}) {
  const { tradeId } = await params;
  return <TradeReplayPanel tradeId={tradeId} />;
}
