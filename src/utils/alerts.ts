import {
  triggerErrorHaptic,
  triggerSuccessHaptic,
  triggerWarningHaptic,
} from "@/utils/haptics";

export type MessageTone = "success" | "warning" | "error" | "info";

export interface GlobalMessage {
  id: number;
  title: string;
  message: string;
  tone: MessageTone;
  confirmation?: {
    confirmLabel: string;
    cancelLabel: string;
    onConfirm: () => void | Promise<void>;
  };
}

type MessageListener = () => void;

let activeMessage: GlobalMessage | null = null;
let nextMessageId = 0;
const listeners = new Set<MessageListener>();

function publishMessage(message: GlobalMessage | null) {
  activeMessage = message;
  listeners.forEach((listener) => listener());
}

export function subscribeToMessages(listener: MessageListener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getActiveMessage() {
  return activeMessage;
}

export function showNotice(title: string, message: string, tone: MessageTone = "info") {
  if (tone === "success") triggerSuccessHaptic();
  if (tone === "warning") triggerWarningHaptic();
  if (tone === "error") triggerErrorHaptic();
  publishMessage({ id: ++nextMessageId, title, message, tone });
}

export function confirmAction(
  title: string,
  message: string,
  confirmLabel: string,
  cancelLabel: string,
  onConfirm: () => void | Promise<void>,
) {
  triggerWarningHaptic();
  publishMessage({
    id: ++nextMessageId,
    title,
    message,
    tone: "warning",
    confirmation: { confirmLabel, cancelLabel, onConfirm },
  });
}

export function dismissMessage(messageId?: number) {
  if (messageId !== undefined && activeMessage?.id !== messageId) return;
  publishMessage(null);
}

export async function runConfirmation(messageId: number) {
  const message = activeMessage;
  if (message?.id !== messageId || !message.confirmation) return;

  try {
    await message.confirmation.onConfirm();
    dismissMessage(messageId);
  } catch (error) {
    console.error("Global confirmation action failed", error);
    dismissMessage(messageId);
    const errorMessage =
      error instanceof Error ? error.message : "Unable to complete this action.";
    showNotice(message.title, errorMessage, "error");
  }
}
