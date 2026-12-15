import { fireEvent, render, screen } from '@testing-library/react';

import FeatureFlagsPanel from '../FeatureFlagsPanel';
import { useChangeFeature, useFeatures } from '@/lib/hooks/adminHooks';

jest.mock('next-intl', () => ({
    useTranslations: () => (key: string, values?: Record<string, unknown>) =>
        values ? `${key}:${Object.values(values).join(':')}` : key,
}));

jest.mock('@/lib/hooks/adminHooks', () => ({
    useFeatures: jest.fn(),
    useChangeFeature: jest.fn(),
}));

const useFeaturesMock = useFeatures as jest.Mock;
const useChangeFeatureMock = useChangeFeature as jest.Mock;
const mutate = jest.fn();

describe('FeatureFlagsPanel', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        useFeaturesMock.mockReturnValue({
            data: [
                { flagKey: 'Feed', enabled: false },
                { flagKey: 'Search', enabled: true },
            ],
            isLoading: false,
            error: null,
        });
        useChangeFeatureMock.mockReturnValue({ mutate, isPending: false });
    });

    it('renders flags and toggles a disabled flag on', () => {
        render(<FeatureFlagsPanel />);

        expect(screen.getByRole('heading', { name: 'featureFlags' })).toBeInTheDocument();
        expect(screen.getByText('Feed')).toBeInTheDocument();
        expect(screen.getByText('Search')).toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: 'toggleFeature:Feed' }));

        expect(mutate).toHaveBeenCalledWith({ key: 'Feed', enabled: true });
    });
});
