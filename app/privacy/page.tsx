// TODO(insan): KVKK aydınlatma metni hukuk onaylı haliyle buraya gelecek
import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = await getTranslations({ locale, namespace: 'legal.privacy' });

  return {
    title: t('title'),
  };
}

export default async function PrivacyPage() {
  const locale = await getLocale();
  const t = await getTranslations({ locale, namespace: 'legal.privacy' });

  return (
    <div className="container mx-auto px-4 py-12 max-w-3xl">
      <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-6">{t('title')}</h1>
      <div className="prose dark:prose-invert max-w-none">
        <p className="text-gray-700 dark:text-gray-300">{t('intro')}</p>
        <h2 className="text-xl font-semibold mt-6 mb-3">{t('section1Title')}</h2>
        <p className="text-gray-700 dark:text-gray-300">{t('section1Body')}</p>
        <h2 className="text-xl font-semibold mt-6 mb-3">{t('section2Title')}</h2>
        <p className="text-gray-700 dark:text-gray-300">{t('section2Body')}</p>
        <h2 className="text-xl font-semibold mt-6 mb-3">{t('section3Title')}</h2>
        <p className="text-gray-700 dark:text-gray-300">{t('section3Body')}</p>
      </div>
    </div>
  );
}
