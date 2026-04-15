/** Ids of the AI services we broadcast to. MUST match `SERVICES[].id` in
 *  `src/services.ts` and the `svcCfg.id` values in the Rust INIT_SCRIPT. */
export type ServiceId = "chatgpt" | "claude" | "gemini";

export type ResponseStatus = "pending" | "streaming" | "done" | "error";

export type ResponseState = {
  status: ResponseStatus;
  text: string;
  error?: string;
};

export type Turn = {
  id: string;
  prompt: string;
  /** One entry per service the prompt was dispatched to. Services that the
   *  user deselected for this turn are absent here. */
  responses: Partial<Record<ServiceId, ResponseState>>;
  createdAt: number;
};

export type ChatState = {
  turns: Turn[];
  /** Which services are currently toggled on for the next send. */
  enabled: Record<ServiceId, boolean>;
};

/** Shape of the `harness:response` payload emitted from injected scripts. */
export type ResponseEvent = {
  turnId: string;
  serviceId: ServiceId;
  text: string;
  isDone: boolean;
  error?: string | null;
};
