import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { mirrorProfile } from '../lib/profileMirror';
import { findOrCreateProfile } from '../lib/profiles';
import { useAppStore } from '../store';
import { track } from '../lib/analytics';
import { prescriberName } from '../lib/prescribers';
import AppFrame from '../components/chrome/AppFrame';
import ScreenBlue from '../components/chrome/ScreenBlue';
import ScreenTransition from '../components/chrome/ScreenTransition';
import PrescriberPicker from '../components/chrome/PrescriberPicker';
import { Button } from '../components/ui/Button';
import { BRAND } from '../styles/tokens';
import { textPx } from '../styles/textSize';

/*
 * Age is collected and never stored - it reaches no UserProfile field, no Dexie
 * table and no Firestore document, which is exactly what the old CareHomeSelector
 * signup did with it.
 *
 * What did go is the old 60-78 range check. The handoff README reads "Age field
 * is removed", but the prototype it documents keeps the field and captions it
 * "Designed for ages 60-80, but open to all ages" - so "remove the age gate"
 * means the validation, not the input. An earlier pass here read the README
 * alone and dropped both. The Oct-20 amends shortened the caption to "Designed
 * for ages 60 - 80 years" without asking for the range check back.
 */
export default function SignupScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const setActiveProfile = useAppStore((s) => s.setActiveProfile);

  // `?test=1` comes from the hidden "New test profile" on Splash.
  const [searchParams] = useSearchParams();
  const testProfile = searchParams.get('test') === '1';
  const [step, setStep] = useState<'details' | 'confirm'>('details');
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [prescriberId, setPrescriberId] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [now, setNow] = useState(new Date());

  // The confirmation screen carries a live clock, per the handoff.
  useEffect(() => {
    if (step !== 'confirm') return;
    const id = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(id);
  }, [step]);

  function handleContinue() {
    if (!name.trim()) {
      setError(t('signup.nameError', 'Please type your name.'));
      return;
    }
    // Required and numeric, but deliberately unbounded: the prototype's caption
    // states 60-80 as the design target, not an eligibility rule.
    if (!age.trim() || !/^\d{1,3}$/.test(age.trim())) {
      setError(t('signup.ageError', 'Please type your age.'));
      return;
    }
    setError('');
    setStep('confirm');
  }

  /*
   * The duplicate-name rule lives in lib/profiles.ts and is tested there: a
   * name that already exists under this prescriber signs in to that profile
   * rather than making a second one. Residents do not remember whether they
   * have signed up before, and two profiles for one person splits their
   * progress and their study data in half.
   */
  async function handleCreate() {
    if (!prescriberId) return;
    setLoading(true);
    setError('');

    try {
      const { profile, created } = await findOrCreateProfile(name, prescriberId, { testProfile });

      // Never waited on: offline, Firebase sign-in fails and its write never resolves.
      void mirrorProfile(profile);

      // Active first: an event takes the resident from the active profile.
      setActiveProfile(profile);
      if (created) void track('profile_created', { language: profile.language });
      void track('signed_in', { via: 'signup' });

      navigate('/app/home');
    } catch {
      setError(t('signup.failed', 'Something went wrong. Please try again.'));
      setLoading(false);
    }
  }

  const label = { color: BRAND.cyan, fontSize: textPx(20) } as const;
  const field = {
    width: '100%', maxWidth: 320, minHeight: 62, marginTop: 8,
    borderRadius: 16, border: '2px solid #D3DBEA', background: '#FFFFFF',
    color: '#1B2438', fontSize: textPx(23), padding: '0 16px', textAlign: 'center',
  } as const;
  /** The captions under each field. Cyan, sized 20% above the prototype for legibility. */
  const hint = {
    maxWidth: 320, margin: '10px 4px 0', fontSize: textPx(20), lineHeight: 1.3,
    fontWeight: 600, color: BRAND.cyan, textWrap: 'pretty',
  } as const;

  return (
    <AppFrame>
      <ScreenBlue>
        <ScreenTransition key={step} name="onboardingStep">
          <div
            style={{
              position: 'relative', flex: 1, minHeight: 0, display: 'flex',
              flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
              padding: '0 24px', textAlign: 'center',
            }}
          >
            <img src="/brand/logo-white.png" alt="" aria-hidden="true" style={{ width: 174, marginBottom: 22 }} />

            {step === 'details' ? (
              <>
                <label className="font-baloo" style={label} htmlFor="signup-name">
                  {t('signup.name', 'Your Name')}
                </label>
                <input
                  id="signup-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="given-name"
                  className="font-baloo"
                  style={field}
                />
                <p className="font-baloo" style={hint}>
                  {t('signup.nameHint', "Your Name helps avoid duplicates and won't be stored for this study.")}
                </p>

                <label className="font-baloo" style={{ ...label, marginTop: 18 }} htmlFor="signup-age">
                  {t('signup.age', 'Your Age')}
                </label>
                <input
                  id="signup-age"
                  value={age}
                  onChange={(e) => setAge(e.target.value.replace(/\D/g, '').slice(0, 3))}
                  inputMode="numeric"
                  autoComplete="off"
                  className="font-baloo"
                  style={field}
                />
                <p className="font-baloo" style={hint}>
                  {t('signup.ageHint', 'Designed for ages 60 - 80 years.')}
                </p>

                <div style={{ width: '100%', maxWidth: 320, marginTop: 18 }}>
                  <Button
                    variant="blue"
                    fullWidth
                    size="md"
                    onClick={() => setPickerOpen(true)}
                    trailing={<span aria-hidden="true" style={{ fontSize: textPx(15) }}>&#9660;</span>}
                  >
                    {t('signup.prescribedBy', 'Recommended by')}
                  </Button>
                </div>

                <p className="font-baloo" style={{ ...label, marginTop: 10 }}>
                  {prescriberId
                    ? prescriberName(prescriberId)
                    : t('signup.tapToChoose', 'Tap to choose')}
                </p>

                {error && (
                  <p role="alert" className="font-baloo" style={{ marginTop: 12, fontSize: textPx(20), color: '#FFD5D5' }}>
                    {error}
                  </p>
                )}

                {prescriberId && (
                  <div style={{ marginTop: 24 }}>
                    <Button variant="green" size="md" onClick={handleContinue} style={{ minWidth: 190 }}>
                      {t('btn.continue', 'Continue')}
                    </Button>
                  </div>
                )}
              </>
            ) : (
              <>
                <h1 className="font-baloo" style={{ fontSize: textPx(26), fontWeight: 700, color: '#FFFFFF' }}>
                  {t('signup.confirmTitle', 'Welcome')}
                </h1>
                <p className="font-baloo" style={{ marginTop: 12, fontSize: textPx(24), fontWeight: 700, color: '#FFFFFF' }}>
                  {name.trim()}
                </p>
                {testProfile && (
                  <p className="font-mono" style={{ marginTop: 6, fontSize: textPx(14), color: '#FFE9A8' }}>
                    TEST PROFILE
                  </p>
                )}
                <p className="font-baloo" style={{ marginTop: 6, fontSize: textPx(19), color: BRAND.cyan }}>
                  {prescriberId ? prescriberName(prescriberId) : ''}
                </p>

                <p className="font-baloo" style={{ marginTop: 20, fontSize: textPx(19), color: BRAND.cyan }}>
                  {now.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}
                  {' · '}
                  {now.toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })}
                </p>

                {error && (
                  <p role="alert" className="font-baloo" style={{ marginTop: 12, fontSize: textPx(17), color: '#FFD5D5' }}>
                    {error}
                  </p>
                )}

                <div style={{ marginTop: 26 }}>
                  <Button
                    variant="green"
                    size="md"
                    onClick={handleCreate}
                    disabled={loading}
                    style={{ minWidth: 200 }}
                  >
                    {t('btn.next', 'Next')}
                  </Button>
                </div>
              </>
            )}
          </div>
        </ScreenTransition>

        {pickerOpen && (
          <PrescriberPicker
            selectedId={prescriberId}
            onSelect={setPrescriberId}
            onClose={() => setPickerOpen(false)}
          />
        )}
      </ScreenBlue>
    </AppFrame>
  );
}
