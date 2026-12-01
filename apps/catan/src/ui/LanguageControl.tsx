import { useI18n } from '../i18n';

export function LanguageControl() {
  const { language, setLanguage, t } = useI18n();

  return (
    <label className="flex items-center gap-2">
      <select
        value={language}
        aria-label={t('language')}
        title={t('language')}
        className="rounded-full border border-(--panel-line) bg-(--panel-raised) px-2.5 py-1.5 text-[13px] text-(--text-dim) focus:border-(--brass) focus:outline-none"
        onChange={(event) => setLanguage(event.currentTarget.value === 'vi' ? 'vi' : 'en')}
      >
        <option value="en">English</option>
        <option value="vi">Tiếng Việt</option>
      </select>
    </label>
  );
}
