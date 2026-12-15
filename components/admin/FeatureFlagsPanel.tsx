'use client';

import { useTranslations } from 'next-intl';

import { useChangeFeature, useFeatures } from '@/lib/hooks/adminHooks';

// A simple component for the toggle switch
const FeatureToggle = ({ featureKey, isEnabled, onToggle, isChanging }: {
    featureKey: string;
    isEnabled: boolean;
    onToggle: (key: string, enabled: boolean) => void;
    isChanging: boolean;
}) => {
    const t = useTranslations('admin');
    return (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.5rem', borderBottom: '1px solid #eee' }}>
            <span>{featureKey}</span>
            <button
                onClick={() => onToggle(featureKey, !isEnabled)}
                disabled={isChanging}
                aria-label={t('toggleFeature', { key: featureKey })}
                style={{
                    padding: '0.5rem 1rem',
                    cursor: 'pointer',
                    backgroundColor: isEnabled ? '#48bb78' : '#f56565',
                    color: 'white',
                    border: 'none',
                    borderRadius: '4px',
                }}
            >
                {isChanging ? t('updating') : (isEnabled ? t('enabled') : t('disabled'))}
            </button>
        </div>
    );
}

export default function FeatureFlagsPanel() {
    const t = useTranslations('admin');
    const { data: features, isLoading: isFeaturesLoading, error } = useFeatures();
    const { mutate: changeFeature, isPending: isChangingFeature } = useChangeFeature();

    return (
        <section aria-labelledby="admin-feature-flags-heading">
            <h2 id="admin-feature-flags-heading">{t('featureFlags')}</h2>

            {isFeaturesLoading && <p>{t('loadingFeatures')}</p>}
            {error && <p style={{ color: 'red' }}>{t('errorFetching', { message: error.message })}</p>}

            {features && (
                <div style={{ border: '1px solid #ddd', borderRadius: '8px' }}>
                    {features.map((flag) => (
                        <FeatureToggle
                            key={flag.flagKey}
                            featureKey={flag.flagKey ?? ''}
                            isEnabled={flag.enabled ?? false}
                            onToggle={(featureKey, newEnabledState) => {
                                changeFeature({ key: featureKey, enabled: newEnabledState });
                            }}
                            isChanging={isChangingFeature}
                        />
                    ))}
                </div>
            )}
        </section>
    );
}
