import { render, screen } from '@testing-library/react';
import PrivacyPage, { generateMetadata } from '../page';
import messages from '@/messages/en.json';

// Resolve keys against the real en.json so a key missing from the message
// catalogue fails the test instead of silently rendering its own name.
jest.mock('next-intl/server', () => ({
  getLocale: async () => 'en',
  getTranslations: async (arg: string | { namespace: string }) => {
    const namespace = typeof arg === 'string' ? arg : arg.namespace;
    return (key: string) => {
      const path = `${namespace}.${key}`.split('.');
      const value = path.reduce<unknown>(
        (acc, segment) =>
          acc && typeof acc === 'object' ? (acc as Record<string, unknown>)[segment] : undefined,
        jest.requireActual('@/messages/en.json') as unknown,
      );
      if (typeof value !== 'string') {
        throw new Error(`Missing translation: ${path.join('.')}`);
      }
      return value;
    };
  },
}));

const t = messages.legal.privacy;

describe('PrivacyPage', () => {
  it('renders the title, intro and all sections from translations', async () => {
    render(await PrivacyPage());

    expect(screen.getByRole('heading', { level: 1, name: t.title })).toBeInTheDocument();
    expect(screen.getByText(t.intro)).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: t.section1Title })).toBeInTheDocument();
    expect(screen.getByText(t.section1Body)).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: t.section2Title })).toBeInTheDocument();
    expect(screen.getByText(t.section2Body)).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: t.section3Title })).toBeInTheDocument();
    expect(screen.getByText(t.section3Body)).toBeInTheDocument();
  });

  it('returns the translated title from generateMetadata', async () => {
    const metadata = await generateMetadata();

    expect(metadata.title).toBe(t.title);
  });
});
