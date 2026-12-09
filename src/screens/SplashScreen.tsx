import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import AppFrame from '../components/chrome/AppFrame';
import ScreenBlue from '../components/chrome/ScreenBlue';
import { Button } from '../components/ui/Button';
import { BRAND } from '../styles/tokens';
import pkg from '../../package.json';
import { textPx } from '../styles/textSize';

/** Taps on the version label that reveal "New test profile". */
const TEST_UNLOCK_TAPS = 5;

/** The way in. Replaces the landing step of the old CareHomeSelector. */
export default function SplashScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [versionTaps, setVersionTaps] = useState(0);

  return (
    <AppFrame>
      <ScreenBlue variant="splash">
        <div
          style={{
            position: 'relative', flex: 1, minHeight: 0,
            display: 'flex', flexDirection: 'column', alignItems: 'center',
            justifyContent: 'center', padding: '0 24px', textAlign: 'center',
          }}
        >
          <img
            src="/brand/logo-white.png"
            alt={t('app.name')}
            style={{ width: 248, maxWidth: '78%' }}
          />
          <p
            className="font-baloo"
            style={{
              marginTop: 18, fontSize: textPx(21), fontWeight: 500,
              color: BRAND.cyan, textWrap: 'pretty',
            }}
          >
            {t('splash.tagline', 'Digital Therapeutic Platform for Cognitive Health')}
          </p>
        </div>

        <div
          style={{
            position: 'relative', display: 'flex', flexDirection: 'column',
            alignItems: 'center', gap: 10, padding: '0 24px 44px',
          }}
        >
          <Button
            variant="blue"
            onClick={() => navigate('/signup')}
            style={{ minWidth: 258 }}
            leading={
              <img
                src="/brand/tree-glyph.png"
                alt=""
                aria-hidden="true"
                width={34}
                height={34}
                style={{ width: 34, height: 34, flexShrink: 0 }}
              />
            }
          >
            {t('btn.getStarted', 'Get Started')}
          </Button>

          <p
            className="font-baloo"
            style={{ marginTop: 14, fontSize: textPx(17), color: BRAND.cyan }}
          >
            {t('splash.alreadyMember', 'Already a Member?')}
          </p>

          <Button
            variant="blue"
            size="md"
            onClick={() => navigate('/signin')}
            style={{ minWidth: 234 }}
          >
            {t('btn.signIn', 'Sign in')}
          </Button>

          {/* Hidden for residents: five taps make a test profile, whose play is tagged
              and kept out of residents' numbers (spec 2026-12-02 section 5). */}
          <button
            type="button"
            onClick={() => setVersionTaps((n) => n + 1)}
            style={{ marginTop: 14, fontSize: textPx(10), color: 'rgba(255,255,255,0.45)' }}
          >
            v{pkg.version}
          </button>
          {versionTaps >= TEST_UNLOCK_TAPS && (
            <button
              type="button"
              onClick={() => navigate('/signup?test=1')}
              className="font-mono"
              style={{ fontSize: textPx(12), color: '#FFE9A8', border: '1px dashed #FFE9A8', borderRadius: 4, padding: '4px 10px' }}
            >
              New test profile
            </button>
          )}
        </div>
      </ScreenBlue>
    </AppFrame>
  );
}
