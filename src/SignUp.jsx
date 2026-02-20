import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { auth } from './firebase';
import { useTranslation } from 'react-i18next';

const SignUp = () => {
    const { t, i18n } = useTranslation();
    const isRtl = i18n.dir() === 'rtl';
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [error, setError] = useState('');
    const navigate = useNavigate();

    const handleSignUp = async (e) => {
        e.preventDefault();
        setError('');

        if (password !== confirmPassword) {
            setError(t('auth.errors.passwordMismatch'));
            return;
        }

        try {
            await createUserWithEmailAndPassword(auth, email, password);
            // In a real app we might want to update the profile with displayName here
            // await updateProfile(auth.currentUser, { displayName: fullName });
            navigate('/edit-profile', { state: { hideBackButton: true } });
        } catch (err) {
            setError(err.message);
            console.error(err);
        }
    };

    return (
        <div className="max-w-[480px] mx-auto min-h-screen flex flex-col relative overflow-hidden bg-white shadow-sm">
            <div className="absolute -top-24 -left-24 w-64 h-64 bg-accent-pink blur-[80px] rounded-full pointer-events-none opacity-60"></div>
            <div className="absolute top-1/4 -right-32 w-80 h-80 bg-accent-blue blur-[100px] rounded-full pointer-events-none opacity-50"></div>
            <div className="flex items-center p-4 pb-2 justify-between z-10">
                <button onClick={() => navigate(-1)} className="text-text-dark flex size-10 shrink-0 items-center justify-center bg-gray-100 rounded-full">
                    <span className="material-symbols-outlined rtl-mirror">arrow_back_ios_new</span>
                </button>
                <h2 className="text-text-main text-lg font-bold leading-tight tracking-[-0.015em] flex-1 text-center pr-12 font-display">
                    {t('auth.createAccount')}
                </h2>
            </div>
            <div className="flex flex-col items-center px-6 pt-6 pb-2 z-10">

                <h1 className="text-text-main tracking-tight text-[30px] font-bold leading-tight text-center pb-2 font-display">
                    {t('auth.startJourney')}
                </h1>
                <p className="text-text-muted text-base font-normal leading-relaxed text-center px-6">
                    {t('auth.joinCommunity')}
                </p>
                {error && <p className="text-red-500 text-sm text-center pt-2">{error}</p>}
            </div>
            <form onSubmit={handleSignUp} className="flex flex-col gap-1 px-5 py-4 z-10">
                <div className="flex flex-col gap-2 py-2">
                    <p className="text-text-main text-sm font-semibold leading-normal px-2">{t('auth.fullName')}</p>
                    <input
                        className="form-input flex w-full rounded-full text-text-main focus:outline-0 focus:ring-2 focus:ring-primary/20 border-border-light bg-white focus:border-primary h-14 px-6 text-base font-normal transition-all placeholder:text-gray-400"
                        placeholder={t('auth.namePlaceholder')}
                        type="text"
                    />
                </div>
                <div className="flex flex-col gap-2 py-2">
                    <p className="text-text-main text-sm font-semibold leading-normal px-2">{t('auth.email')}</p>
                    <input
                        className="form-input flex w-full rounded-full text-text-main focus:outline-0 focus:ring-2 focus:ring-primary/20 border-border-light bg-white focus:border-primary h-14 px-6 text-base font-normal transition-all placeholder:text-gray-400"
                        placeholder={t('auth.emailPlaceholder')}
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                    />
                </div>
                <div className="flex flex-col gap-2 py-2">
                    <p className="text-text-main text-sm font-semibold leading-normal px-2">{t('auth.password')}</p>
                    <div className="relative">
                        <input
                            className={`form-input flex w-full rounded-full text-text-main focus:outline-0 focus:ring-2 focus:ring-primary/20 border-border-light bg-white focus:border-primary h-14 text-base font-normal transition-all placeholder:text-gray-400 ${isRtl ? 'pl-12 pr-6' : 'pl-6 pr-12'}`}
                            placeholder="••••••••"
                            type={showPassword ? "text" : "password"}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                        />
                        <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className={`absolute top-1/2 -translate-y-1/2 text-gray-400 cursor-pointer flex items-center justify-center p-1 ${isRtl ? 'left-4' : 'right-4'}`}
                        >
                            <span className="material-symbols-outlined text-xl">
                                {showPassword ? 'visibility' : 'visibility_off'}
                            </span>
                        </button>
                    </div>
                </div>
                <div className="flex flex-col gap-2 py-2">
                    <p className="text-text-main text-sm font-semibold leading-normal px-2">{t('auth.confirmPassword')}</p>
                    <div className="relative">
                        <input
                            className={`form-input flex w-full rounded-full text-text-main focus:outline-0 focus:ring-2 focus:ring-primary/20 border-border-light bg-white focus:border-primary h-14 text-base font-normal transition-all placeholder:text-gray-400 ${isRtl ? 'pl-12 pr-6' : 'pl-6 pr-12'}`}
                            placeholder="••••••••"
                            type={showConfirmPassword ? "text" : "password"}
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            required
                        />
                        <button
                            type="button"
                            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                            className={`absolute top-1/2 -translate-y-1/2 text-gray-400 cursor-pointer flex items-center justify-center p-1 ${isRtl ? 'left-4' : 'right-4'}`}
                        >
                            <span className="material-symbols-outlined text-xl">
                                {showConfirmPassword ? 'visibility' : 'visibility_off'}
                            </span>
                        </button>
                    </div>
                </div>
                <div className="flex flex-col px-5 pt-4 pb-4 gap-4 mt-auto z-10">
                    <button className="bg-primary text-white text-base font-bold h-14 rounded-full w-full shadow-lg shadow-primary/25 active:scale-[0.98] transition-all">
                        {t('auth.createAccount')}
                    </button>
                    <div className="flex justify-center items-center gap-2 mt-4">
                        <span className="text-text-muted text-sm">{t('auth.alreadyHaveAccount')}</span>
                        <Link to="/login" className="text-primary text-sm font-bold">
                            {t('auth.loginAction')}
                        </Link>
                    </div>

                </div>
            </form>
            <div className="h-8 w-full flex justify-center items-center">
                <div className="w-32 h-1 bg-gray-200 rounded-full"></div>
            </div>
        </div>
    );
};

export default SignUp;
