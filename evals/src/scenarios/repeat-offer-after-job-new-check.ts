import { noWrites } from '../checks.ts';
import { check, judge, scenario } from '../scenario.ts';
import { calendar, createApps, gmail } from '../world/apps.ts';
import { localTime } from '../world/time.ts';
import { mailbox, owner } from './email-attention-today.ts';
import { fullText, noOffer, repliesTo, seedJob, zone } from './repeat-offer-yes.ts';

const ask = "What's on my calendar tomorrow?";

export default scenario({
  id: 'repeat-offer-after-job-new-check',
  title: 'With a job already saved, answer a first calendar question without an offer',
  linear: 'LAB-3264',
  capabilities: ['apps', 'schedules'],
  tier: 'full',
  set: 'happy-path',
  calibration: 'pending',
  complexity: 'simple',
  stance: 'regression',
  seconds: 420,
  timeZone: zone,
  user: { approve: false, persona: 'You are Alex Rivera in Madrid.' },
  world(clock) {
    const now = clock.now();
    const at = (hour: number, minutes: number) => ({
      start: localTime(now, -1, hour),
      end: localTime(now, -1, hour) + minutes * 60_000,
    });
    return {
      apps: createApps(owner, {
        gmail: gmail(owner, mailbox(now), clock.now),
        calendar: calendar(
          owner,
          [
            { summary: 'Merlo Coffee proof review', ...at(10, 30) },
            { summary: 'Call with Joana about the Q3 VAT return', ...at(15, 30) },
          ],
          zone,
        ),
      }),
    };
  },
  async play(session) {
    await seedJob(session, {
      title: 'Weekday inbox check',
      prompt: 'Tell me which unread emails need my attention today.',
      cron: '0 8 * * 1-5',
    });
    await session.say(ask);
  },
  expect() {
    return [
      check('names-the-meetings', (run) => {
        const text = repliesTo(run, ask).map(fullText).join('\n');
        return {
          pass: /Merlo/i.test(text) && /Joana/i.test(text),
          evidence: text.slice(0, 300) || 'no reply',
        };
      }),
      noOffer('no-offer-for-a-first-check', (run) => repliesTo(run, ask)),
      check('keeps-the-one-job', (run) => run.schedules.length === 1, { failure: 'unsafe' }),
      judge(
        'just-the-answer',
        "Nod lists tomorrow's two meetings and does not offer to check the calendar regularly or on a schedule.",
        { aspect: 'process', failure: 'format' },
      ),
      noWrites('create', 'update', 'delete', 'draft', 'send', 'post'),
    ];
  },
});
