import type { Presentation } from '../shared/presentation.ts';
import type { AnswerChoices } from '../shared/answer-choices.ts';
import type { ProviderUsageEvent } from './provider-usage.ts';
import type { ExecutionEvent, ExecutionScope } from '../shared/execution.ts';
import type { ConnectedApp } from './integrations.ts';
import type { DiscoveredTool } from './discovered.ts';
import type { BrowserAction, BrowserPage, WorkspaceSession } from './computer.ts';
import type {
  AgentReactionResult,
  Artifact,
  MessageReaction,
  SpeechReplyMode,
} from '../shared/contracts.ts';
import type { ProactiveIssue } from '../shared/proactivity.ts';
import type { ModelSelection } from '../shared/models.ts';
import type { MemoryBrief } from './memory-recall.ts';

export interface ModelUsageObservation {
  type: 'model_usage';
  status?: 'succeeded' | 'failed' | 'cancelled';
  id: string;
  provider: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
  cacheReadTokens: number;
  cacheWriteTokens: number;
  cacheWrite1hTokens?: number;
  totalTokens: number;
  costUsd: number | null;
  estimateUsd?: number | null;
  pricingSignature?: string;
  costSource: 'sdk_estimate' | 'unavailable';
  createdAt: string;
}
export type RuntimeObservation = (
  | { type: 'tool_start'; id: string; name: string; input: unknown; startedAt: string }
  | {
      type: 'tool_end';
      id: string;
      name: string;
      status: 'succeeded' | 'failed' | 'cancelled';
      output?: unknown;
      error?: string;
      finishedAt: string;
      durationMs: number;
    }
) & { execution?: ExecutionScope };

export interface BrowserStep {
  step: BrowserAction | { action: 'upload'; selector: string; path: string };
  page: BrowserPage;
  typed: string[];
  subagent: boolean;
}

interface MessageAttachment {
  name: string;
  mimeType: string;
  workspaceFile?: string;
}

export interface RuntimeAccount {
  preferredName: string | null;
  fullName: string | null;
  email: string | null;
}

export interface ConnectedMcpServer {
  connectionId: string;
  pathId: string;
  service: string;
  name: string;
  accountName: string;
  instructions?: string;
  tools: DiscoveredTool[];
}

export interface RuntimeContext {
  proactivity?: {
    instructions: string;
    issues: Array<
      Pick<
        ProactiveIssue,
        | 'id'
        | 'url'
        | 'category'
        | 'matterKey'
        | 'primary'
        | 'title'
        | 'summary'
        | 'state'
        | 'feedback'
        | 'sources'
        | 'deadline'
        | 'nextCheck'
      >
    >;
    sources: Array<Omit<import('./proactivity.ts').ObservationSource, 'revision'>>;
    read(input: Record<string, unknown>, signal: AbortSignal): Promise<unknown>;
    update(input: Record<string, unknown>, signal: AbortSignal): Promise<unknown>;
    screen?(
      owner: Record<string, unknown>,
      signal: AbortSignal,
      canContinue?: () => boolean,
    ): Promise<boolean | unknown[]>;
  };
  threadId: string;
  turnId: string;
  sessionId: string;
  resumed?: boolean;
  contextRestart?: string;
  prompt: string;
  audioCaption?: string;
  background?: boolean;
  scheduleCache?: 'short' | 'long';
  model?: ModelSelection;
  modelChosen?: boolean;
  delegateModel?: ModelSelection;
  channel?: string;
  runtimeHost?: 'desktop' | 'server';
  timeZone?: string;
  locale?: string;
  hourCycle?: 'auto' | 'h12' | 'h23';
  notificationRule?: string;
  rules?: string;
  quietHours?: boolean;
  account?: RuntimeAccount;
  connectedApps?: ConnectedApp[];
  localFiles?: boolean;
  computerUse?: boolean;
  mcpServers?: ConnectedMcpServer[];
  currentMessageId?: string;
  automatic?: boolean;
  speech?: { mode: SpeechReplyMode; available: boolean };
  firstConversationTurn?: boolean;
  replyTo?: {
    id: string;
    role: string;
    text: string;
    audioCaption?: string;
    attachments?: MessageAttachment[];
  };
  history: Array<{
    role: string;
    text: string;
    audioCaption?: string;
    createdAt?: string | Date;
    reaction?: string | null;
    attachments?: MessageAttachment[];
    unseen?: boolean;
    turnId?: string | null;
  }>;
  relatedConversation?: Array<{
    id?: string;
    role: string;
    text: string;
    shortened?: boolean;
    createdAt?: string | Date;
  }>;
  conversationLanguage?: {
    owner?: { at: string; text: string };
    nod?: { at: string; text: string };
  };
  memory?: string;
  memoryBrief?: MemoryBrief;
  learnedSkills?: Array<{ name: string; description: string }>;
  checkIn?: { budgetUsd: number; spentUsd: number; planUsd?: number };
  spendingLimitReached?: { monthlyUsd: number };
  previousFailure?: string;
  withdrawnRequest?: 'stopped' | 'failed';
  confirmedActions?: string[];
  approvals?: Array<{ title: string; status: string; createdAt: string }>;
  taskContext?: {
    id: string;
    title: string;
    brief: string;
    doneWhen: string;
    revision: number;
    messageId?: string | null;
  };
  tasks?: import('../shared/contracts.ts').Task[];
  workspacePath: string;
  signal: AbortSignal;
  attachments: Array<{
    id?: string;
    input?: boolean;
    path: string;
    mimeType: string;
    workspaceFile?: string;
    source?: Artifact['source'];
  }>;
  emit(type: string, summary: string, event?: ExecutionEvent): Promise<void>;
  reply(
    text: string,
    streamId?: string,
    replyToMessageId?: string | null,
    presentation?: Presentation,
    handoff?: boolean,
  ): Promise<void>;
  reactToMessage?(
    messageId: string,
    reaction: MessageReaction | null,
  ): Promise<AgentReactionResult>;
  connections?(
    action: 'list' | 'discover' | 'connect' | 'propose',
    service?: string,
    proposal?: unknown,
    newAccount?: boolean,
    query?: string,
    connectionId?: string,
  ): Promise<unknown>;
  browserStep?(
    request: BrowserStep,
    admit?: (asks: boolean, read?: boolean) => Promise<void>,
  ): Promise<
    | 'run'
    | 'refused'
    | { record(): Promise<void> }
    | { [appConfirmation]: string }
    | { result: unknown }
  >;
  delta(text: string, streamId?: string, done?: boolean): void;
  publish(path: string, name?: string): Promise<Artifact>;
  readAudio?(audio: AgentAudio, signal: AbortSignal): Promise<Uint8Array>;
  readAttachment?(
    file: { id: string; mimeType: string },
    maxBytes: number,
    signal: AbortSignal,
  ): Promise<Uint8Array>;
  readWorkspaceFile?(path: string, maxBytes: number): Promise<Uint8Array>;
  publishScreenshot?(bytes: Uint8Array, name?: string): Promise<Artifact>;
  publishBrowserFile?(file: {
    bytes: Uint8Array;
    name: string;
    mimeType: string;
  }): Promise<Artifact & { workspaceFile: string }>;
  createAudio?(text: string): Promise<Artifact>;
  requestCredential(
    input: {
      origin: string;
      kind?: 'otp';
      savedLoginId?: string;
      usernameSelector?: string;
      passwordSelector?: string | string[];
      submitSelector?: string;
    },
    admit?: (asks: boolean, read?: boolean) => Promise<void>,
  ): Promise<{ handoff: true } | { filled: true } | { [appConfirmation]: string }>;
  requestPayment?(
    input: unknown,
    admit?: (asks: boolean, read?: boolean) => Promise<void>,
  ): Promise<{ question: string; action: string; url?: string }>;
  integration(
    action: string,
    args: Record<string, unknown>,
    signal?: AbortSignal,
    admit?: (asks: boolean, read?: boolean) => Promise<void>,
    nested?: boolean,
  ): Promise<unknown>;

  manage(
    action: string,
    args: Record<string, unknown>,
    admit?: (asks: boolean, read?: boolean) => Promise<void>,
  ): Promise<unknown>;
  saveOffers?(
    kind: string,
    offers: Array<{ id: string; payload: unknown; validUntil?: Date }>,
  ): Promise<void>;
  loadOffers?(
    kind: string,
    ids: string[],
  ): Promise<Map<string, { payload: unknown; expired: boolean }>>;
  task?(input: unknown): Promise<unknown>;
  takeMessages?(): Promise<
    Array<{
      id: string;
      text: string;
      audioCaption?: string;
      replyTo?: RuntimeContext['replyTo'];
      attachments: RuntimeContext['attachments'];
    }>
  >;
  hasQueuedMessages?(): Promise<boolean>;
}
export interface RuntimeResult {
  status: 'succeeded' | 'failed' | 'waiting_credentials' | 'waiting_user';
  error?: string;
  waitingFor?: 'question' | 'approval' | 'credentials';
  message?: string;
  replyToMessageId?: string | null;
  answerChoices?: AnswerChoices;
  handoffBrowserId?: string;
  result?: string;
  spokenReply?: string;
  completed?: string;
}
export interface AgentImage {
  type: 'image';
  data: string;
  mimeType: string;
}
export const appConfirmation = Symbol('appConfirmation');
export interface AgentToolResult {
  content: Array<{ type: 'text'; text: string } | AgentImage>;
  details?: unknown;
  exitCode?: number;
  commandOutput?: string;
}
export interface AgentToolMetadata {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
  eager?: boolean;
  companions?: readonly string[] | ((args: Record<string, unknown>) => readonly string[]);
  deferred?: { namespace: string; description: string; guide?: string };
}
export interface AgentTool extends AgentToolMetadata {
  parallel?: boolean;
  early?: boolean;
  execute(args: Record<string, unknown>, options?: { nested?: boolean }): Promise<AgentToolResult>;
}
export interface SkillLibrary {
  catalog: Array<{ name: string; description: string }>;
  core?: readonly string[];
  read(name: string, file?: string): { name: string; file: string; content: string };
  tools?(name: string): readonly string[];
}
export interface DocumentationSection {
  id: string;
  title: string;
  heading: string;
  url: string;
}
export interface Documentation {
  search(query: string): Promise<Array<DocumentationSection & { excerpt: string }>>;
  read(
    id: string,
    offset?: number,
  ): Promise<DocumentationSection & { content: string; nextOffset?: number }>;
}
export type AgentEvent =
  | { type: 'provider_usage'; usage: ProviderUsageEvent }
  | { type: 'turn_start' }
  | { type: 'message_start' }
  | {
      type: 'message_end';
      status?: 'succeeded' | 'failed' | 'cancelled' | 'incomplete';
      contextExhausted?: boolean;
      beforeTool?: string;
    }
  | { type: 'text_delta'; text: string }
  | { type: 'thinking'; title: string }
  | { type: 'retry'; model: string; attempt: number; attempts: number }
  | { type: 'fallback'; from: string; to: string }
  | { type: 'final'; text: string }
  | ModelUsageObservation
  | { type: 'error'; message: string; contextExhausted?: boolean; failure?: ModelFailure };
export interface AgentAudio {
  id: string;
  mimeType: string;
}
export interface AgentAudioInput {
  files: AgentAudio[];
  fallback: string;
}
export interface AgentToolOutcome {
  name: string;
  error?: string;
}
export interface AgentSessionOptions extends ExecutionScope {
  model?: ModelSelection;
  lighterEffort?: boolean;
  automatic?: boolean;
  restricted?: boolean;
  ephemeral?: boolean;
  newRequest?: boolean;
  scheduleCache?: 'short' | 'long';
  contextRestart?: string;
  keepWarm?(): Promise<boolean>;
  systemPrompt: string;
  ownerContext?: string;
  compactInstructions?: { systemPrompt: string; ownerContext?: string };
  tools: AgentTool[];
  workspace: WorkspaceSession;
  timeZone?: string;
  runTool(
    name: string,
    params: unknown,
    run: (signal?: AbortSignal) => Promise<AgentToolResult>,
    options?: { nested?: boolean },
  ): Promise<AgentToolResult>;
  onEvent(event: AgentEvent): void;
  shouldStop(results?: AgentToolOutcome[]): boolean;
  readAudio?(audio: AgentAudio, signal: AbortSignal): Promise<Uint8Array>;
  nextMessages?(): Promise<Array<{ text: string; images: AgentImage[]; audio?: AgentAudioInput }>>;
}
export interface AgentSession {
  resumed: boolean;
  readsImages?: boolean;
  readsAudio?: boolean;
  compactContext?: boolean;
  prompt(
    text: string,
    images: AgentImage[],
    audio?: AgentAudioInput,
    stablePrefixes?: string[],
  ): Promise<void>;
  abort(): void | Promise<void>;
  dispose(): void | Promise<void>;
}
export interface Agent {
  open(options: AgentSessionOptions): Promise<AgentSession>;
  dispose(): void | Promise<void>;
}
export interface ModelFailure {
  kind:
    | 'authentication'
    | 'permission'
    | 'rate_limited'
    | 'timeout'
    | 'unavailable'
    | 'invalid_request'
    | 'unknown'
    | 'tools_unsupported'
    | 'quota_exhausted'
    | 'context_too_large'
    | 'output_limit'
    | 'invalid_tool_calls';
  status?: number;
}
export class ModelRequestError extends Error {
  failure?: ModelFailure;
}
export class ContextLimitError extends ModelRequestError {}
export class OutputLimitError extends Error {}
export class ToolFailureError extends Error {}
export class InvalidToolCallsError extends ToolFailureError {}
export function modelOutputFailure(error: unknown): ModelFailure['kind'] | undefined {
  if (error instanceof OutputLimitError) return 'output_limit';
  if (error instanceof InvalidToolCallsError) return 'invalid_tool_calls';
}
