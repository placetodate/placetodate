import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { sendPasswordResetEmail } from 'firebase/auth';
import { auth } from './firebase';
import { useTranslation } from 'react-i18next';

const ForgotPassword = () => {
    const { t, i18n } = useTranslation();
    const isRtl = i18n.dir() === 'rtl';
    const [email, setEmail] = useState('');
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const handleResetPassword = async (e) => {
        e.preventDefault();
        setError('');
        setMessage('');
        setLoading(true);

        try {
            await sendPasswordResetEmail(auth, email);
            setMessage(t('auth.resetEmailSent'));
            setTimeout(() => {
                navigate('/login');
            }, 3000);
        } catch (err) {
            console.error(err);
            setError(t('auth.errors.generic'));
            // You might want to map specific firebase errors here like 'auth/user-not-found'
            if (err.code === 'auth/user-not-found') {
                setError(t('chat.userNotFound'));
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex flex-col items-center">
            <div className="relative flex h-full min-h-screen w-full max-w-[430px] flex-col bg-background-soft overflow-x-hidden shadow-xl border-x border-border-light">
                <div className="pt-6"></div>

                <div className="flex items-center p-4 pb-2 justify-between z-10 px-6">
                    <button onClick={() => navigate(-1)} className="text-text-dark flex size-10 shrink-0 items-center justify-center bg-gray-100 rounded-full">
                        <span className="material-symbols-outlined rtl-mirror">arrow_back_ios_new</span>
                    </button>
                    <div className="flex-1"></div>
                </div>

                <div className="px-6 text-center mt-8 flex flex-col items-center">
                    <div className="size-24 rounded-full bg-primary/10 flex items-center justify-center mb-6 text-primary">
                        <span className="material-symbols-outlined text-5xl">lock_reset</span>
                    </div>
                    <h1 className="text-text-main tracking-tight text-[32px] font-bold leading-tight">
                        {t('auth.forgotPasswordTitle')}
                    </h1>
                    <p className="text-text-muted text-base font-normal leading-normal pb-8 pt-4 max-w-[80%]">
                        {t('auth.forgotPasswordDesc')}
                    </p>
                    {error && <p className="text-red-500 text-sm pb-2 font-medium bg-red-50 px-4 py-2 rounded-lg w-full">{error}</p>}
                    {message && <p className="text-green-600 text-sm pb-2 font-medium bg-green-50 px-4 py-2 rounded-lg w-full">{message}</p>}
                </div>

                <form onSubmit={handleResetPassword} className="flex flex-col gap-5 px-6">
                    <label className="flex flex-col w-full">
                        <p className="text-text-main text-sm font-semibold leading-normal pb-2 px-1">{t('auth.email')}</p>
                        <div className="relative">
                            <span className={`material-symbols-outlined absolute top-1/2 -translate-y-1/2 text-text-muted/50 ${isRtl ? 'right-4' : 'left-4'}`}>
                                mail
                            </span>
                            <input
                                className={`flex w-full rounded-2xl text-text-main focus:outline-0 focus:ring-2 focus:ring-primary/30 border border-border-light bg-white h-14 text-base font-normal transition-all disabled:opacity-50 disabled:cursor-not-allowed ${isRtl ? 'pr-12 pl-4' : 'pl-12 pr-4'}`}
                                placeholder={t('auth.emailPlaceholder')}
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                                disabled={loading}
                            />
                        </div>
                    </label>

                    <button
                        disabled={loading}
                        className="mt-4 w-full h-14 bg-primary text-white font-bold rounded-2xl text-lg shadow-md shadow-primary/20 hover:bg-primary/90 active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
                    >
                        {loading ? (
                            <div className="size-6 border-3 border-white border-t-transparent rounded-full animate-spin"></div>
                        ) : (
                            t('auth.sendResetLink')
                        )}
                    </button>
                </form>

                <div className="mt-auto pb-8 pt-4 px-6 text-center">
                    <Link className="text-primary font-bold hover:underline" to="/login">
                        {t('auth.backToLogin')}
                    </Link>
                </div>

                <div className="fixed top-[5%] left-[-15%] w-72 h-72 bg-primary-light/40 rounded-full blur-[80px] pointer-events-none"></div>
                <div className="fixed bottom-[10%] right-[-15%] w-80 h-80 bg-accent-blue/50 rounded-full blur-[80px] pointer-events-none"></div>
            </div>
        </div>
    );
};

export default ForgotPassword;
