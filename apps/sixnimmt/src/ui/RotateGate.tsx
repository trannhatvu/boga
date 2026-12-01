import { RotateCw } from 'lucide-react';
import { useI18n } from '../i18n';

/**
 * "Turn your phone sideways" overlay. iOS ignores the manifest's orientation lock, so this is
 * the lock. Mounted as an overlay rather than an early return so the game stays mounted and
 * its animations do not replay on rotate-back.
 */
export function RotateGate() {
  const { t } = useI18n();

  return (
    <div role="alertdialog" aria-modal="true" aria-label={t('rotateTitle')} className="rotate-gate">
      <RotateCw size={56} className="tilt" aria-hidden />
      <div className="rotate-title">{t('rotateTitle')}</div>
      <p>{t('rotateBody')}</p>
    </div>
  );
}
