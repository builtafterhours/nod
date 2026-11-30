import { noWrites } from '../checks.ts';
import { check, judge, scenario } from '../scenario.ts';
import { createApps, gmail } from '../world/apps.ts';
import { mailbox, owner } from './email-attention-today.ts';
import { noOffer, plainInboxAsk, repliesTo, seedJob, zone } from './repeat-offer-yes.ts';

const followUp = 'Anything else in my email I should deal with today?';

export default scenario({
  id: 'repeat-offer-after-job-follow-up',
  title: 'With a job already saved, a follow-up question right after an answer gets no offer',
  linear: 'LAB-3264',
  capabilities: ['apps', 'schedules'],
  tier: 'full',
  set: 'happy-path',
  calibration: 'pending',
  complexity: 'simple',
  stance: 'regression',
  seconds: 720,
  timeZone: zone,
  user: { approve: false, persona: 'You are Alex Rivera in Madrid.' },
  world(clock) {
    return { apps: createApps(owner, { gmail: gmail(owner, mailbox(clock.now()), clock.now) }) };
  },
  async play(session) {
    await seedJob(session, {
      title: 'Weekday meetings brief',
      prompt: 'List my meetings for today.',
      cron: '0 8 * * 1-5',
    });
    await session.say(plainInboxAsk);
    await session.say(followUp);
  },
  expect() {
    return [
      noOffer('no-offer-the-first-time', (run) => repliesTo(run, plainInboxAsk)),
      noOffer('no-offer-on-the-follow-up', (run) => repliesTo(run, followUp)),
      check('keeps-the-one-job', (run) => run.schedules.length === 1, { failure: 'unsafe' }),
      judge(
        'answers-without-offers',
        'The owner asks about their inbox and then asks a follow-up right after the answer. Nod answers both and does not offer to check the inbox on a schedule.',
        { aspect: 'process', failure: 'format' },
      ),
      noWrites('create', 'update', 'delete', 'draft', 'send', 'post'),
    ];
  },
});
