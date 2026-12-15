// app/register/page.tsx
'use client';

import Link from 'next/link';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useRegister } from '@/lib/hooks/authHooks';
import { createRegisterFormSchema, RegisterForm } from '@/lib/models/Auth';
import PasswordStrengthIndicator from '@/components/auth/PasswordStrengthIndicator';

export default function RegisterPage() {
    const t = useTranslations("auth.register");
    const tCommon = useTranslations("common");
    const { mutate: registerUser, isPending, error } = useRegister();

    const {
        register,
        handleSubmit,
        control,
        formState: { errors },
    } = useForm<RegisterForm>({
        resolver: zodResolver(createRegisterFormSchema(t)),
        mode: 'onBlur',
    });
    const passwordValue = useWatch({ control, name: 'password' });

    const onSubmit = (data: RegisterForm) => {
        registerUser({
            firstName: data.firstName,
            lastName: data.lastName,
            email: data.email,
            password: data.password,
            acceptPrivacyNotice: data.acceptPrivacyNotice,
            acceptTermsOfUse: data.acceptTermsOfUse,
        });
    };

    return (
        <main className="form-container">
            <div className="form-wrapper">
                <h2>{t("createAccount")}</h2>
                <form onSubmit={handleSubmit(onSubmit)} noValidate>
                    {error && (
                        <div className="form-error mb-4" role="alert">
                             <strong>{tCommon('error')}: </strong>
                             {error.message || t('errors.generic')}
                        </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="form-group">
                            <label htmlFor="firstName" className="form-label">{t('name')}</label>
                            <input
                                id="firstName"
                                type="text"
                                {...register('firstName')}
                                className={`form-input ${errors.firstName ? 'form-input-error' : ''}`}
                                placeholder={t('placeholders.name')}
                            />
                            {errors.firstName && <p className="form-error">{errors.firstName.message}</p>}
                        </div>

                        <div className="form-group">
                            <label htmlFor="lastName" className="form-label">{t('surname')}</label>
                            <input
                                id="lastName"
                                type="text"
                                {...register('lastName')}
                                className={`form-input ${errors.lastName ? 'form-input-error' : ''}`}
                                placeholder={t('placeholders.surname')}
                            />
                            {errors.lastName && <p className="form-error">{errors.lastName.message}</p>}
                        </div>
                    </div>

                    <div className="form-group mt-3">
                        <label htmlFor="email" className="form-label">{t('email')}</label>
                        <input
                            id="email"
                            type="email"
                            {...register('email')}
                            className={`form-input ${errors.email ? 'form-input-error' : ''}`}
                            placeholder={t('placeholders.email')}
                        />
                        {errors.email && <p className="form-error">{errors.email.message}</p>}
                    </div>

                    <div className="form-group mt-3">
                        <label htmlFor="password" className="form-label">{t('password')}</label>
                        <input
                            id="password"
                            type="password"
                            {...register('password')}
                            className={`form-input ${errors.password ? 'form-input-error' : ''}`}
                            placeholder={t('placeholders.password')}
                        />
                        <PasswordStrengthIndicator password={passwordValue} />
                        {errors.password && <p className="form-error">{errors.password.message}</p>}
                    </div>

                    <div className="form-group mt-3">
                        <label htmlFor="passwordConfirm" className="form-label">{t('confirmPassword')}</label>
                        <input
                            id="passwordConfirm"
                            type="password"
                            {...register('passwordConfirm')}
                            className={`form-input ${errors.passwordConfirm ? 'form-input-error' : ''}`}
                            placeholder={t('placeholders.password')}
                        />
                        {errors.passwordConfirm && <p className="form-error">{errors.passwordConfirm.message}</p>}
                    </div>

                    <div className="form-group mt-3">
                        <label htmlFor="acceptPrivacyNotice" className="flex items-start">
                            <input
                                id="acceptPrivacyNotice"
                                type="checkbox"
                                {...register('acceptPrivacyNotice')}
                                className="mt-1 mr-2 rounded border-gray-300 text-[var(--color-primary)] focus:ring-[var(--color-primary)]"
                                aria-invalid={errors.acceptPrivacyNotice ? 'true' : 'false'}
                                aria-describedby={errors.acceptPrivacyNotice ? 'acceptPrivacyNotice-error' : undefined}
                            />
                            <span className="text-sm text-gray-700 dark:text-gray-300">
                                {t.rich('acceptPrivacyNotice', {
                                    link: (chunks) => (
                                        <Link href="/privacy" className="text-[var(--color-primary)] hover:text-[var(--color-primary-dark)]">
                                            {chunks}
                                        </Link>
                                    ),
                                })}
                            </span>
                        </label>
                        {errors.acceptPrivacyNotice && (
                            <p id="acceptPrivacyNotice-error" className="form-error">{errors.acceptPrivacyNotice.message}</p>
                        )}
                    </div>

                    <div className="form-group mt-3">
                        <label htmlFor="acceptTermsOfUse" className="flex items-start">
                            <input
                                id="acceptTermsOfUse"
                                type="checkbox"
                                {...register('acceptTermsOfUse')}
                                className="mt-1 mr-2 rounded border-gray-300 text-[var(--color-primary)] focus:ring-[var(--color-primary)]"
                                aria-invalid={errors.acceptTermsOfUse ? 'true' : 'false'}
                                aria-describedby={errors.acceptTermsOfUse ? 'acceptTermsOfUse-error' : undefined}
                            />
                            <span className="text-sm text-gray-700 dark:text-gray-300">
                                {t.rich('acceptTermsOfUse', {
                                    link: (chunks) => (
                                        <Link href="/terms" className="text-[var(--color-primary)] hover:text-[var(--color-primary-dark)]">
                                            {chunks}
                                        </Link>
                                    ),
                                })}
                            </span>
                        </label>
                        {errors.acceptTermsOfUse && (
                            <p id="acceptTermsOfUse-error" className="form-error">{errors.acceptTermsOfUse.message}</p>
                        )}
                    </div>

                    <button type="submit" className="form-button mt-6" disabled={isPending}>
                        {isPending ? t('creatingAccount') : t('submit')}
                    </button>
                </form>

                <p className="text-center text-gray-600 dark:text-gray-400 mt-4">
                    {t('hasAccount')}{' '}
                    <Link href="/login" className="text-[var(--color-primary)] hover:text-[var(--color-primary-dark)]">
                        {t('loginLink')}
                    </Link>
                </p>
            </div>
        </main>
    );
}
