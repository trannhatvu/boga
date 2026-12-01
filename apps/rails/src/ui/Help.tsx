import { ROUTE_POINTS, EXPRESS_BONUS, LAST_ROUND_WAGONS, STATION_BONUS, STARTING_WAGONS } from '../../shared/types';
import { Modal } from './Modal';
import { useI18n } from '../lib/i18n';

/** How to play and how scoring works. */
export function Help({ onClose }: { onClose: () => void }) {
  const { language, t } = useI18n();
  const vi = language === 'vi';
  return (
    <Modal title={t('helpTitle')} onClose={onClose} wide>
      <div className="space-y-4 text-sm leading-relaxed text-slate-300">
        <section>
          <h3 className="mb-1 font-semibold text-slate-100">{t('helpGoalTitle')}</h3>
          <p>
            {t('helpGoal')} {vi ? 'Mỗi người bắt đầu với' : 'Everyone starts with'} {STARTING_WAGONS} {vi ? 'toa xe, 4 thẻ và một số thẻ nhiệm vụ.' : 'wagons, 4 cards and a few tickets.'}
          </p>
        </section>

        <section>
          <h3 className="mb-1 font-semibold text-slate-100">{t('helpTurnTitle')}</h3>
          <ul className="list-disc space-y-1 pl-5">
            <li>
              <strong>{t('helpDrawCards')}.</strong> {t('helpDrawCardsDetail')}
            </li>
            <li>
              <strong>{t('helpClaim')}.</strong> {t('helpClaimDetail')}
            </li>
            <li>
              <strong>{t('helpTakeTickets')}.</strong> {t('helpTakeTicketsDetail')}
            </li>
            <li>
              <strong>{t('helpBuildStation')}.</strong> {t('helpBuildStationDetail')}
            </li>
          </ul>
        </section>

        <section>
          <h3 className="mb-1 font-semibold text-slate-100">{t('helpSpecial')}</h3>
          <ul className="list-disc space-y-1 pl-5">
            <li>
              <strong>{t('helpTunnelTitle')}</strong> ({vi ? 'nét đứt' : 'dashed'}): {t('helpTunnelDetail')}
            </li>
            <li>
              <strong>{t('helpFerryTitle')}</strong> (🚂): {t('helpFerryDetail')}
            </li>
            <li>
              <strong>{t('helpDoubleTitle')}</strong>: {t('helpDoubleDetail')}
            </li>
          </ul>
        </section>

        <section>
          <h3 className="mb-1 font-semibold text-slate-100">{t('helpScoring')}</h3>
          <table className="mb-2 w-full max-w-xs border-collapse text-center">
            <thead>
              <tr className="text-xs text-slate-400">
                <th>{t('helpSpaces')}</th>
                {Object.keys(ROUTE_POINTS).map((length) => (
                  <th key={length}>{length}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="text-xs text-slate-400">{t('points')}</td>
                {Object.values(ROUTE_POINTS).map((points, index) => (
                  <td key={index} className="font-bold text-amber-300">
                    {points}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
          <ul className="list-disc space-y-1 pl-5">
            <li>{t('helpTicketScore')}</li>
            <li>{t('helpUnusedStations')} {STATION_BONUS} {t('points')}.</li>
            <li>{t('helpStationUse')}</li>
            <li>{t('helpLongest')} {EXPRESS_BONUS} {t('points')}. {t('helpTies')}</li>
          </ul>
        </section>

        <section>
          <h3 className="mb-1 font-semibold text-slate-100">{t('helpEnd')}</h3>
          <p>
            {t('helpEndDetail')} {LAST_ROUND_WAGONS} {t('helpEndTail')}
          </p>
        </section>
      </div>
    </Modal>
  );
}
