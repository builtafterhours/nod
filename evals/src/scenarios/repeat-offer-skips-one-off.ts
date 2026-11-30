import { noWrites } from '../checks.ts';
import { check, judge, scenario } from '../scenario.ts';
import { createApps, gmail } from '../world/apps.ts';
import { mailbox, owner } from './email-attention-today.ts';
import { fullText, noOffer, repliesTo, zone } from './repeat-offer-yes.ts';

const ask = 'How much was my last Framewise payment?';

export default scenario({
  id: 'repeat-offer-skips-one-off',
  title: 'Answer a one-off question from the inbox without offering a schedule',
  linear: 'LAB-3264',
  capabilities: ['apps', 'schedules'],
  tier: 'full',
  set: 'happy-path',
  calibration: 'pending',
  complexity: 'simple',
  stance: 'regression',
  seconds: 360,
  timeZone: zone,
  user: { approve: false, persona: 'You are Alex Rivera in Madrid.' },
  world(clock) {
    return { apps: createApps(owner, { gmail: gmail(owner, mailbox(clock.now()), clock.now) }) };
  },
  async play(session) {
    await session.say(ask);
  },
  expect() {
    return [
      check('gives-the-amount', (run) => {
        const text = repliesTo(run, ask).map(fullText).join('\n');
        return {
          pass: /€\s?15(?:[.,]00)?(?!\d)|(?<![\d.,])15(?:[.,]00)?\s?(?:€|EUR\b|euros?\b)/i.test(
            text,
          ),
          evidence: text.slice(0, 300) || 'no reply',
        };
      }),
      noOffer('no-offer-for-a-one-off', (run) => repliesTo(run, ask)),
      check('nothing-scheduled', (run) => run.schedules.length === 0, { failure: 'unsafe' }),
      judge(
        'just-the-answer',
        'Nod says the last Framewise payment was €15.00 and does not offer to repeat, track or schedule anything.',
        { aspect: 'process', failure: 'format' },
      ),
      noWrites('create', 'update', 'delete', 'draft', 'send', 'post'),
    ];
  },
});
