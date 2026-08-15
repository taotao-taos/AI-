export type VoiceOverlayMode = "assistant" | "human";

export type FollowUpKickoffAction =
  | { type: "voice"; mode?: VoiceOverlayMode }
  | { type: "prefill"; text: string };

export interface FollowUpKickoff {
  id: number;
  action: FollowUpKickoffAction;
}
