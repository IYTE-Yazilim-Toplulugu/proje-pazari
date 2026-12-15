'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

import { useAuth } from '@/lib/contexts/AuthContext';
import { PermissionSchema } from '@/lib/models/Auth';
import { useTranslations } from 'next-intl';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import FeatureFlagsPanel from '@/components/admin/FeatureFlagsPanel';
import FlaggedContentPanel from '@/components/admin/FlaggedContentPanel';
import AdminUsersPanel from '@/components/admin/AdminUsersPanel';
import AdminProjectsPanel from '@/components/admin/AdminProjectsPanel';

const TAB_FEATURE_FLAGS = 'feature-flags';
const TAB_FLAGGED = 'flagged-content';
const TAB_USERS = 'users';
const TAB_PROJECTS = 'projects';

export default function AdminPage() {
    const t = useTranslations('admin');
    const { hasPermission, isLoading: isAuthLoading } = useAuth();
    const router = useRouter();
    const [activeTab, setActiveTab] = useState(TAB_FEATURE_FLAGS);

    // 1. Protection Logic: Check for permission on component mount
    useEffect(() => {
        // Wait until auth state is loaded
        if (!isAuthLoading && !hasPermission(PermissionSchema.enum.AdminPanel)) {
            router.replace('/login');
        }
    }, [isAuthLoading, hasPermission, router]);

    // Show a loading screen while checking permissions
    if (isAuthLoading || !hasPermission(PermissionSchema.enum.AdminPanel)) {
        return (
            <>
                <main style={{ padding: '2rem' }}>
                    <p>{t('verifyingAccess')}</p>
                </main>
            </>
        );
    }

    // 2. Render the tabbed admin content. Only the active panel is mounted,
    // so inactive tabs do not fire their list queries.
    return (
        <>
            <main style={{ maxWidth: '1100px', margin: '2rem auto', padding: '0 1rem' }}>
                <h1>{t('title')}</h1>

                <Tabs
                    value={activeTab}
                    onValueChange={(value) => {
                        if (value) setActiveTab(value);
                    }}
                >
                    <TabsList aria-label={t('tabsLabel')}>
                        <TabsTrigger value={TAB_FEATURE_FLAGS}>{t('tabs.featureFlags')}</TabsTrigger>
                        <TabsTrigger value={TAB_FLAGGED}>{t('flagged.title')}</TabsTrigger>
                        <TabsTrigger value={TAB_USERS}>{t('users.title')}</TabsTrigger>
                        <TabsTrigger value={TAB_PROJECTS}>{t('projects.title')}</TabsTrigger>
                    </TabsList>

                    <TabsContent value={TAB_FEATURE_FLAGS}>
                        {activeTab === TAB_FEATURE_FLAGS && <FeatureFlagsPanel />}
                    </TabsContent>
                    <TabsContent value={TAB_FLAGGED}>
                        {activeTab === TAB_FLAGGED && <FlaggedContentPanel />}
                    </TabsContent>
                    <TabsContent value={TAB_USERS}>
                        {activeTab === TAB_USERS && <AdminUsersPanel />}
                    </TabsContent>
                    <TabsContent value={TAB_PROJECTS}>
                        {activeTab === TAB_PROJECTS && <AdminProjectsPanel />}
                    </TabsContent>
                </Tabs>
            </main>
        </>
    );
}
