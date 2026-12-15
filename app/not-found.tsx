'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';

export default function NotFound() {
  const t = useTranslations('notFound');

  return (
    <div className="container mx-auto px-4 py-16 text-center">
      <h1 className="text-2xl font-bold mb-4">404 - {t('title')}</h1>
      <p className="text-muted-foreground mb-6">
        {t('description')}
      </p>
      <Link href="/" className="text-[var(--color-primary)] hover:text-[var(--color-primary-dark)]">
        {t('homeLink')}
      </Link>
    </div>
  );
}
