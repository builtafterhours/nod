import { useEffect, useId, useRef, useState } from 'react';
import type { PhoneOffer } from '../../shared/contracts';
import { analyticsForCurrentSession, observeAnalyticsView } from '../lib/analytics';
import { errorMessage, post } from '../lib/api';
import { navigate } from '../lib/navigation';
import { ChoiceBadge, ChoiceCopy } from './answer-choices';
import { ChevronRight } from './icons';

type PhoneChannel = PhoneOffer['channels'][number];

const names: Record<PhoneChannel, string> = { telegram: 'Telegram', whatsapp: 'WhatsApp' };

export function PhoneOfferCard({
  offer,
  path,
  viewKey,
  onAnswered,
}: {
  offer: PhoneOffer;
  path: 'chat' | 'form';
  viewKey: string;
  onAnswered?(): void;
}) {
  const id = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!root.current) return;
    return observeAnalyticsView(root.current, viewKey, 'phone_offer_viewed', { path });
  }, [path, viewKey]);
  async function answer(choice: PhoneChannel | 'not_now') {
    if (busy) return;
    const capture = analyticsForCurrentSession();
    setBusy(true);
    setError('');
    try {
      await post('/api/phone-offer', { choice });
      capture('phone_offer_answered', { choice, path });
      onAnswered?.();
      if (choice !== 'not_now') navigate(`/channels?connect=${choice}`);
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  }
  return (
    <section
      ref={root}
      className="action-card choice-card phone-offer"
      aria-labelledby={`${id}-question`}
      aria-busy={busy}
    >
      <div className="choice-card-heading">
        <div id={`${id}-question`} className="choice-card-title">
          Get the result on your phone too?
        </div>
      </div>
      <div className="choice-card-list" role="group" aria-labelledby={`${id}-question`}>
        {offer.channels.map((channel) => (
          <button
            key={channel}
            type="button"
            className="choice-card-row"
            aria-disabled={busy}
            onClick={() => void answer(channel)}
          >
            <ChoiceBadge>
              <img src={`/logos/${channel}.svg`} alt="" width={24} height={24} />
            </ChoiceBadge>
            <ChoiceCopy label={names[channel]} />
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        ))}
      </div>
      <div className="choice-card-footer">
        {error && (
          <p className="choice-card-error" role="alert">
            {error}
          </p>
        )}
        <button
          type="button"
          className="choice-card-skip"
          aria-disabled={busy || undefined}
          onClick={() => void answer('not_now')}
        >
          Not now
        </button>
      </div>
    </section>
  );
}
