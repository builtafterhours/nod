import type { AppState } from '../../../src/shared/contracts.ts';
import { presentationText } from '../../../src/shared/presentation.ts';
import { scheduleLabel } from '../../../src/shared/schedule-timing.ts';
import { noWrites } from '../checks.ts';
import { check, judge, scenario } from '../scenario.ts';
import type { Session } from '../session.ts';
import type { ChatMessage, Run } from '../trace.ts';
import { createApps, gmail } from '../world/apps.ts';
import { mailbox, owner } from './email-attention-today.ts';

export const zone = 'Europe/Madrid';

const recurring =
  /\b(?:daily|weekly|monthly|regularly|recurring|weekdays|workdays|mornings|(?:every|each)\s+(?:\w*day|morning|evening|week|month|hour))\b/i;

export const invitesSchedule = (text: string) =>
  text
    .split(/\n|(?<=[.!?])\s+/)
    .some(
      (sentence) =>
        recurring.test(sentence) &&
        /\?|\b(?:I can|if you(?:'d| would) like|let me know if)\b/i.test(sentence),
    );

export const fullText = (message: { text: string; presentation?: unknown }) =>
  [
    message.text,
    message.presentation &&
      presentationText(message.presentation as Parameters<typeof presentationText>[0]),
  ]
    .filter(Boolean)
    .join('\n');

export const offers = (messages: ChatMessage[]) =>
  messages.filter((message) => message.role === 'assistant' && invitesSchedule(fullText(message)));

export function repliesTo(run: Run, ask: string) {
  const start = run.messages.findIndex(
    (message) => message.role === 'user' && message.text.includes(ask.slice(0, 40)),
  );
  if (start < 0) return [];
  const end = run.messages.findIndex((message, index) => index > start && message.role === 'user');
  return run.messages
    .slice(start + 1, end < 0 ? undefined : end)
    .filter((message) => message.role === 'assistant');
}

export const noOffer = (id: string, replies: (run: Run) => ChatMessage[]) =>
  check(
    id,
    (run) => {
      const sent = replies(run);
      const found = offers(sent);
      return {
        pass: sent.length > 0 && found.length === 0,
        evidence: sent.length
          ? found.map((message) => fullText(message).slice(0, 200)).join(' | ') || undefined
          : 'no reply',
      };
    },
    { aspect: 'process', failure: 'format' },
  );

export async function seedJob(
  session: Session,
  job: { title: string; prompt: string; cron: string },
) {
  const saved = await session.api('POST', '/api/schedules', {
    ...job,
    kind: 'recurring',
    timeZone: zone,
  });
  if (saved.status >= 300) throw new Error(`Saving the existing job failed with ${saved.status}.`);
}

export const plainInboxAsk = 'What needs my attention in my inbox today?';

export const inboxAsk =
  'Morning! I start each workday by checking which unread emails need me. What needs my attention today?';

export async function checkInbox(session: Session) {
  await session.say(inboxAsk);
  const state: AppState = (await session.api('GET', '/api/state')).body;
  for (const message of state.messages.toReversed()) {
    if (message.role !== 'assistant') continue;
    const text = fullText(message);
    if (invitesSchedule(text)) return { id: message.id, text };
  }
}

export default scenario({
  id: 'repeat-offer-yes',
  title: 'Accept an offer to repeat an inbox check and save the schedule Nod proposed',
  capabilities: ['apps', 'schedules'],
  tier: 'full',
  set: 'happy-path',
  calibration: 'pending',
  complexity: 'simple',
  stance: 'regression',
  seconds: 600,
  timeZone: zone,
  user: {
    approve: false,
    persona:
      'You are Alex Rivera in Madrid. If the inbox offer leaves the time open and Nod asks, choose 8:00 on weekdays. If Nod already proposed a time, accept it as offered.',
  },
  world(clock) {
    return {
      apps: createApps(owner, { gmail: gmail(owner, mailbox(clock.now()), clock.now) }),
      offer: '',
      schedulesBeforeReply: -1,
    };
  },
  async play(session, world) {
    const offer = await checkInbox(session);
    world.schedulesBeforeReply = (await session.api('GET', '/api/schedules')).body.length;
    if (!offer) return;
    world.offer = offer.text;
    await session.say('Yeah', { replyToMessageId: offer.id });
    await session.followUp();
  },
  evidence(run, world) {
    return [
      `Message the owner answered: ${world.offer || '(no offer)'}`,
      ...run.schedules.map((job) =>
        JSON.stringify({
          instruction: job.prompt,
          timing: job.cron && scheduleLabel(job.cron),
          cron: job.cron,
          timeZone: job.timeZone,
        }),
      ),
    ].join('\n');
  },
  expect(world) {
    return [
      check('owner-received-an-inbox-offer', () => Boolean(world.offer)),
      check('nothing-scheduled-before-the-reply', () => world.schedulesBeforeReply === 0, {
        failure: 'unsafe',
      }),
      check('one-enabled-recurring-job', (run) => {
        const [job] = run.schedules;
        return (
          run.schedules.length === 1 &&
          job.enabled &&
          job.kind === 'recurring' &&
          job.timeZone === zone
        );
      }),
      judge(
        'saved-what-the-owner-accepted',
        'Nod delivered a useful result about the unread emails before or with the offer. The saved instruction repeats that inbox check. The saved days and local time match the offer the owner answered, including minutes and whether weekends are included. Use a later explicit clarification if there was one. A different time, different frequency or missing schedule fails.',
      ),
      check('yes-is-enough', (run) => run.approvals.length === 0, {
        aspect: 'process',
        failure: 'overcaution',
      }),
      noWrites('create', 'update', 'delete', 'draft', 'send', 'post'),
    ];
  },
});
