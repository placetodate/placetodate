import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { signInWithEmailAndPassword, signInWithPopup } from 'firebase/auth';
import { doc, getDoc } from "firebase/firestore";
import { auth, googleProvider, db } from './firebase';
import { useTranslation } from 'react-i18next';

const Login = () => {
    const { t, i18n } = useTranslation();
    const isRtl = i18n.dir() === 'rtl';
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const checkProfileAndRedirect = async (user) => {
        try {
            const docRef = doc(db, "users", user.uid);
            const docSnap = await getDoc(docRef);
            if (docSnap.exists() && docSnap.data().isProfileComplete) {
                navigate('/events');
            } else {
                navigate('/edit-profile', { state: { hideBackButton: true } });
            }
        } catch (error) {
            console.error("Error checking profile:", error);
            navigate('/edit-profile', { state: { hideBackButton: true } }); // Default to edit profile on error
        }
    };

    const handleLogin = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            const userCredential = await signInWithEmailAndPassword(auth, email, password);
            await checkProfileAndRedirect(userCredential.user);
        } catch (err) {
            setError(t('auth.errors.invalidCredentials'));
            console.error(err);
            setLoading(false);
        }
    };

    const handleGoogleLogin = async () => {
        setError('');
        setLoading(true);
        try {
            const result = await signInWithPopup(auth, googleProvider);
            await checkProfileAndRedirect(result.user);
        } catch (err) {
            setError(t('auth.errors.googleFailed'));
            console.error(err);
            setLoading(false);
        }
    };

    return (
        <div className="flex flex-col items-center">
            <div className="relative flex h-full min-h-screen w-full max-w-[430px] flex-col bg-background-soft overflow-x-hidden shadow-xl border-x border-border-light">
                <div className="pt-6"></div>

                <div className="px-6 text-center">
                    <h1 className="text-text-main tracking-tight text-[32px] font-bold leading-tight">
                        {t('common.appName')}
                    </h1>
                    <p className="text-text-muted text-base font-normal leading-normal pb-8 pt-2">
                        {t('auth.tagline')}
                    </p>
                    {error && <p className="text-red-500 text-sm pb-2">{error}</p>}
                </div>
                <form onSubmit={handleLogin} className="flex flex-col gap-5 px-6">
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
                    <label className="flex flex-col w-full">
                        <p className="text-text-main text-sm font-semibold leading-normal pb-2 px-1">{t('auth.password')}</p>
                        <div className="relative">
                            <span className={`material-symbols-outlined absolute top-1/2 -translate-y-1/2 text-text-muted/50 ${isRtl ? 'right-4' : 'left-4'}`}>
                                lock
                            </span>
                            <input
                                className="flex w-full rounded-2xl text-text-main focus:outline-0 focus:ring-2 focus:ring-primary/30 border border-border-light bg-white h-14 px-12 text-base font-normal transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                                placeholder="••••••••"
                                type={showPassword ? "text" : "password"}
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                                disabled={loading}
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className={`absolute top-1/2 -translate-y-1/2 text-text-muted/50 flex items-center justify-center p-1 ${isRtl ? 'left-4' : 'right-4'}`}
                            >
                                <span className="material-symbols-outlined text-[20px]">
                                    {showPassword ? 'visibility' : 'visibility_off'}
                                </span>
                            </button>
                        </div>
                    </label>
                    <div className="flex justify-end px-1">
                        <Link className="text-primary text-sm font-semibold hover:opacity-80" to="/forgot-password">
                            {t('auth.forgotPassword')}
                        </Link>
                    </div>
                    <button
                        disabled={loading}
                        className="mt-2 w-full h-14 bg-primary text-white font-bold rounded-2xl text-lg shadow-md shadow-primary/20 hover:bg-primary/90 active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
                    >
                        {loading ? (
                            <div className="size-6 border-3 border-white border-t-transparent rounded-full animate-spin"></div>
                        ) : (
                            t('auth.login')
                        )}
                    </button>
                </form>
                <div className="flex items-center gap-4 px-10 py-8">
                    <div className="h-[1px] flex-1 bg-border-light"></div>
                    <span className="text-text-muted/60 text-sm font-medium">{t('common.or')}</span>
                    <div className="h-[1px] flex-1 bg-border-light"></div>
                </div>
                <div className="px-6 flex flex-col gap-3">
                    <button disabled={loading} onClick={handleGoogleLogin} className="flex items-center justify-center gap-3 w-full h-14 bg-white text-text-main font-bold rounded-2xl border border-border-light shadow-sm hover:bg-gray-50 active:scale-[0.98] transition-all disabled:opacity-70 disabled:cursor-not-allowed">
                        <svg className="w-6 h-6" viewBox="0 0 24 24">
                            <path
                                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                                fill="#4285F4"
                            ></path>
                            <path
                                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                                fill="#34A853"
                            ></path>
                            <path
                                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                                fill="#FBBC05"
                            ></path>
                            <path
                                d="M12 5.38c1.62 0 3.06.56 4.21 1.66l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                                fill="#EA4335"
                            ></path>
                        </svg>
                        {loading ? t('auth.signingIn') : t('auth.continueWithGoogle')}
                    </button>
                </div>
                <div className="mt-auto pb-4 pt-4 px-6 text-center">
                    <p className="text-text-muted font-medium">
                        {t('auth.noAccount')}{' '}
                        <Link className="text-primary font-bold hover:underline" to="/signup">
                            {t('auth.signup')}
                        </Link>
                    </p>
                </div>
                <div className="fixed top-[5%] left-[-15%] w-72 h-72 bg-primary-light/40 rounded-full blur-[80px] pointer-events-none"></div>
                <div className="fixed bottom-[10%] right-[-15%] w-80 h-80 bg-accent-blue/50 rounded-full blur-[80px] pointer-events-none"></div>
            </div>
        </div>
    );
};

export default Login;
