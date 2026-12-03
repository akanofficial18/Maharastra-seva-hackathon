import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  checkRecordedAudioExists,
  formatMissingVoiceMessage,
  getSpeechLocale,
  RECORDED_MARATHI_AUDIO_ASSETS,
  selectStrictVoice,
  type VoiceLike,
} from './speechAudio.ts';

const SAMPLE_VOICES_WITH_MR: VoiceLike[] = [
  { name: 'Microsoft David', lang: 'en-US' },
  { name: 'Microsoft Heera', lang: 'en-IN' },
  { name: 'Google हिन्दी', lang: 'hi-IN' },
  { name: 'Google मराठी', lang: 'mr-IN' },
];

const SAMPLE_VOICES_WITHOUT_MR: VoiceLike[] = [
  { name: 'Microsoft David', lang: 'en-US' },
  { name: 'Microsoft Heera', lang: 'en-IN' },
  { name: 'Google हिन्दी', lang: 'hi-IN' },
];

describe('Multilingual Speech Synthesis & Recorded Marathi Audio Fallback', () => {
  it('1. Maps Marathi, Hindi, and English to exact BCP-47 locales (mr-IN, hi-IN, en-IN)', () => {
    assert.equal(getSpeechLocale('mr'), 'mr-IN');
    assert.equal(getSpeechLocale('hi'), 'hi-IN');
    assert.equal(getSpeechLocale('en'), 'en-IN');
  });

  it('2. Selects exact mr-IN Marathi voice when available and NEVER silently substitutes Hindi or English when missing', () => {
    const matched = selectStrictVoice(SAMPLE_VOICES_WITH_MR, 'mr');
    assert.ok(matched);
    assert.equal(matched!.lang, 'mr-IN');
    assert.equal(matched!.name, 'Google मराठी');

    // Also supports underscore locale format (e.g. Android WebView mr_IN)
    const underscoreMatched = selectStrictVoice(
      [{ name: 'Android Marathi', lang: 'mr_IN' }],
      'mr'
    );
    assert.ok(underscoreMatched);
    assert.equal(underscoreMatched!.name, 'Android Marathi');

    // Critical requirement: when only English & Hindi voices exist, MUST return null (never hi-IN or en-IN)
    const missing = selectStrictVoice(SAMPLE_VOICES_WITHOUT_MR, 'mr');
    assert.equal(missing, null);
  });

  it('3. Selects Hindi (hi-IN) and English (en-IN / en-US) voices accurately without cross-language substitution', () => {
    const hiVoice = selectStrictVoice(SAMPLE_VOICES_WITH_MR, 'hi');
    assert.ok(hiVoice);
    assert.equal(hiVoice!.lang, 'hi-IN');

    // Hindi must not fall back to Marathi or English
    const noHi = selectStrictVoice(
      [
        { name: 'Microsoft Heera', lang: 'en-IN' },
        { name: 'Google मराठी', lang: 'mr-IN' },
      ],
      'hi'
    );
    assert.equal(noHi, null);

    // English prefers en-IN over en-US when both are present, and falls back to en-US if en-IN is absent
    const enPreferred = selectStrictVoice(SAMPLE_VOICES_WITH_MR, 'en');
    assert.ok(enPreferred);
    assert.equal(enPreferred!.lang, 'en-IN');

    const enFallback = selectStrictVoice(
      [
        { name: 'Microsoft David', lang: 'en-US' },
        { name: 'Google हिन्दी', lang: 'hi-IN' },
      ],
      'en'
    );
    assert.ok(enFallback);
    assert.equal(enFallback!.lang, 'en-US');
  });

  it('4. Recorded Marathi audio probe accepts audio/* responses and rejects SPA 200 text/html fallbacks', async () => {
    const fakeAudioFetch = (async () =>
      new Response(null, {
        status: 200,
        headers: { 'Content-Type': 'audio/mpeg' },
      })) as unknown as typeof fetch;

    const fakeSpaHtmlFetch = (async () =>
      new Response('<!doctype html>', {
        status: 200,
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
      })) as unknown as typeof fetch;

    const fake404Fetch = (async () =>
      new Response(null, { status: 404 })) as unknown as typeof fetch;

    assert.equal(
      await checkRecordedAudioExists(
        RECORDED_MARATHI_AUDIO_ASSETS.antibiotic_completion.path,
        fakeAudioFetch
      ),
      true
    );
    assert.equal(
      await checkRecordedAudioExists(
        RECORDED_MARATHI_AUDIO_ASSETS.antibiotic_completion.path,
        fakeSpaHtmlFetch
      ),
      false
    );
    assert.equal(
      await checkRecordedAudioExists(
        RECORDED_MARATHI_AUDIO_ASSETS.antibiotic_completion.path,
        fake404Fetch
      ),
      false
    );
  });

  it('5. Produces understandable localized Marathi, Hindi, and English missing-voice messages', () => {
    const mrMsg = formatMissingVoiceMessage(
      'mr',
      RECORDED_MARATHI_AUDIO_ASSETS.antibiotic_completion.path
    );
    assert.match(mrMsg, /mr-IN/);
    assert.match(mrMsg, /antibiotic_completion\.mp3/);
    assert.match(mrMsg, /मराठी/);

    const hiMsg = formatMissingVoiceMessage('hi');
    assert.match(hiMsg, /hi-IN/);
    assert.match(hiMsg, /हिन्दी/);

    const enMsg = formatMissingVoiceMessage('en');
    assert.match(enMsg, /English/i);
  });
});
