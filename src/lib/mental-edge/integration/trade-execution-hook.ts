import { updateConfidenceCalibration } from "@/lib/mental-edge/scoring/confidence-calibrator";
import { calculateDisciplineScore } from "@/lib/mental-edge/scoring/discipline-scorer";
import { detectTilt } from "@/lib/mental-edge/scoring/tilt-detector";

export async function onTradeExecutionCreated(userId: string, tradeExecutionId: string): Promise<void> {
  await calculateDisciplineScore(userId, tradeExecutionId).catch(error => {
    console.error("[MentalEdge] discipline scorer failed", {
      userId,
      tradeExecutionId,
      error: String(error),
    });
  });
}

export async function onTradeExecutionClosed(userId: string, tradeExecutionId: string): Promise<void> {
  await Promise.allSettled([
    updateConfidenceCalibration(userId, tradeExecutionId),
    calculateDisciplineScore(userId, tradeExecutionId),
    detectTilt(userId),
  ]).catch(error => {
    console.error("[MentalEdge] post-close hooks failed", {
      userId,
      tradeExecutionId,
      error: String(error),
    });
  });
}
