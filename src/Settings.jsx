import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { auth, db } from './firebase'; // Adjust paths as needed
import { signOut } from 'firebase/auth';
import { doc, updateDoc, getDoc, deleteDoc } from 'firebase/firestore';
import { seedDatabase, addDummyUsers } from './utils/seeder';
import BottomNav from './BottomNav';
import { useTranslation } from 'react-i18next';

const Settings = () => {
    const { t, i18n } = useTranslation();
    const navigate = useNavigate();
    const [isFrozen, setIsFrozen] = useState(false);
    const [loading, setLoading] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [showLanguageModal, setShowLanguageModal] = useState(false);
    const [isDarkMode, setIsDarkMode] = useState(false);
    const [aiHelperEnabled, setAiHelperEnabled] = useState(false);
    const [aiPersona, setAiPersona] = useState('amplifier');
    const user = auth.currentUser;

    useEffect(() => {
        // Initialize state based on current class
        if (document.documentElement.classList.contains('dark')) {
            setIsDarkMode(true);
        }
    }, []);

    const toggleTheme = (e) => {
        const isDark = e.target.checked;
        setIsDarkMode(isDark);
        if (isDark) {
            document.documentElement.classList.add('dark');
            localStorage.setItem('theme', 'dark');
        } else {
            document.documentElement.classList.remove('dark');
            localStorage.setItem('theme', 'light');
        }
    };

    useEffect(() => {
        const fetchUserData = async () => {
            if (user) {
                try {
                    const docRef = doc(db, 'users', user.uid);
                    const docSnap = await getDoc(docRef);
                    if (docSnap.exists()) {
                        const data = docSnap.data();
                        setIsFrozen(data.isFrozen || false);
                        setAiHelperEnabled(data.aiHelperEnabled || false);
                        setAiPersona(data.aiPersona || 'amplifier');
                    }
                } catch (error) {
                    console.error("Error fetching user data:", error);
                }
            }
        };
        fetchUserData();
    }, [user]);

    const handleLogout = async () => {
        try {
            await signOut(auth);
            navigate('/login');
        } catch (error) {
            console.error("Error signing out:", error);
        }
    };

    const handleFreezeAccount = async (e) => {
        const newValue = e.target.checked;
        setIsFrozen(newValue);
        if (user) {
            try {
                const docRef = doc(db, 'users', user.uid);
                await updateDoc(docRef, { isFrozen: newValue });
            } catch (error) {
                console.error("Error updating freeze status:", error);
                // Revert if error
                setIsFrozen(!newValue);
            }
        }
    };

    const handleAiHelperToggle = async (e) => {
        const newValue = e.target.checked;
        setAiHelperEnabled(newValue);
        if (user) {
            try {
                const docRef = doc(db, 'users', user.uid);
                await updateDoc(docRef, { aiHelperEnabled: newValue });
            } catch (error) {
                console.error("Error updating AI Helper status:", error);
                setAiHelperEnabled(!newValue);
            }
        }
    };

    const handlePersonaChange = async (persona) => {
        setAiPersona(persona);
        if (user) {
            try {
                const docRef = doc(db, 'users', user.uid);
                await updateDoc(docRef, { aiPersona: persona });
            } catch (error) {
                console.error("Error updating AI Persona:", error);
            }
        }
    };

    const handleDeleteAccount = () => {
        setShowDeleteModal(true);
    };

    const confirmDelete = async () => {
        setLoading(true);
        try {
            if (user) {
                // Logic to delete user data from Firestore
                await deleteDoc(doc(db, 'users', user.uid));
                // Logic to delete user from Auth (requires re-authentication usually, but we'll try direct delete)
                await user.delete();
                navigate('/login');
            }
        } catch (error) {
            console.error("Error deleting account:", error);
            alert("Failed to delete account. You may need to re-login first.");
        } finally {
            setLoading(false);
            setShowDeleteModal(false);
        }
    };

    const handleContactUs = () => {
        navigate('/contact');
    };

    const handleSeedDatabase = async () => {
        if (!window.confirm("WARNING: This will delete ALL users and events. Are you sure?")) return;

        setLoading(true);
        const result = await seedDatabase();
        setLoading(false);
        alert(result.message);
    };

    const handleAddDummyUsers = async () => {
        setLoading(true);
        const result = await addDummyUsers();
        setLoading(false);
        alert(result.message);
    };

    return (
        <div className="bg-background-light dark:bg-background-dark text-text-dark dark:text-white font-display min-h-screen flex justify-center transition-colors duration-300">
            <div className="relative flex h-full min-h-screen w-full max-w-md flex-col bg-background-light dark:bg-background-dark overflow-x-hidden shadow-2xl transition-colors duration-300">
                {/* Top App Bar */}
                <div className="shrink-0 z-40 w-full flex items-center bg-white/80 dark:bg-black/80 backdrop-blur-md p-4 justify-between border-b border-border-light dark:border-white/10 sticky top-0 transition-colors duration-300">
                    <button
                        onClick={() => navigate(-1)}
                        className="text-text-dark dark:text-white flex size-10 shrink-0 items-center justify-center cursor-pointer bg-gray-100 dark:bg-white/10 rounded-full hover:bg-gray-200 dark:hover:bg-white/20 transition-colors"
                    >
                        <span className="material-symbols-outlined text-xl rtl-mirror">arrow_back_ios_new</span>
                    </button>
                    <h2 className="text-text-dark dark:text-white text-lg font-bold leading-tight tracking-tight flex-1 text-center">{t('settings.title')}</h2>
                    <div className="size-10"></div>
                </div>

                <div className="flex flex-col flex-1 pb-24">
                    {/* Account Management Section */}
                    <h3 className="text-text-dark dark:text-white text-lg font-bold leading-tight tracking-[-0.015em] px-4 pb-2 pt-6">{t('settings.accountManagement')}</h3>

                    {/* Contact Us ListItem */}
                    <button
                        onClick={handleContactUs}
                        className="flex items-center gap-4 bg-white dark:bg-white/5 mx-4 mt-2 p-4 rounded-xl border border-gray-100 dark:border-white/10 shadow-sm transition-all active:scale-95 w-[92%]"
                    >
                        <div className="flex items-center gap-4 flex-1">
                            <div className="text-primary flex items-center justify-center rounded-lg bg-pink-100 dark:bg-primary/20 shrink-0 size-10">
                                <span className="material-symbols-outlined">chat</span>
                            </div>
                            <p className="text-text-dark dark:text-white text-base font-medium leading-normal flex-1 text-left truncate">{t('settings.contactUs')}</p>
                        </div>
                        <div className="shrink-0 text-gray-400 dark:text-white/40">
                            <span className="material-symbols-outlined">chevron_right</span>
                        </div>
                    </button>

                    {/* Freeze Account ListItem (with Toggle) */}
                    <div className="flex items-center gap-4 bg-white dark:bg-white/5 mx-4 mt-2 p-4 rounded-xl border border-gray-100 dark:border-white/10 shadow-sm transition-colors">
                        <div className="flex items-center gap-4 flex-1">
                            <div className="text-primary flex items-center justify-center rounded-lg bg-pink-100 dark:bg-primary/20 shrink-0 size-12">
                                <span className="material-symbols-outlined">ac_unit</span>
                            </div>
                            <div className="flex flex-col justify-center">
                                <p className="text-text-dark dark:text-white text-base font-medium leading-normal">{t('settings.freezeAccount')}</p>
                                <p className="text-primary text-sm font-normal leading-tight">{t('settings.freezeAccountDesc')}</p>
                            </div>
                        </div>
                        <div className="shrink-0" dir="ltr">
                            <label className="relative flex h-[31px] w-[51px] cursor-pointer items-center rounded-full border-none bg-gray-200 dark:bg-white/20 p-0.5 transition-colors duration-200 has-[:checked]:bg-primary">
                                <div className={`h-[27px] w-[27px] rounded-full bg-white shadow-md transform transition-transform duration-200 ${isFrozen ? 'translate-x-[20px]' : 'translate-x-0'}`}></div>
                                <input
                                    className="hidden"
                                    type="checkbox"
                                    checked={isFrozen}
                                    onChange={handleFreezeAccount}
                                />
                            </label>
                        </div>
                    </div>

                    {/* Dark Mode Toggle */}
                    <div className="flex items-center gap-4 bg-white dark:bg-white/5 mx-4 mt-2 p-4 rounded-xl border border-gray-100 dark:border-white/10 shadow-sm transition-colors">
                        <div className="flex items-center gap-4 flex-1">
                            <div className="text-primary flex items-center justify-center rounded-lg bg-pink-100 dark:bg-primary/20 shrink-0 size-12">
                                <span className="material-symbols-outlined">dark_mode</span>
                            </div>
                            <div className="flex flex-col justify-center">
                                <p className="text-text-dark dark:text-white text-base font-medium leading-normal">{t('settings.darkMode')}</p>
                                <p className="text-primary text-sm font-normal leading-tight">{t('settings.darkModeDesc')}</p>
                            </div>
                        </div>
                        <div className="shrink-0" dir="ltr">
                            <label className="relative flex h-[31px] w-[51px] cursor-pointer items-center rounded-full border-none bg-gray-200 dark:bg-white/20 p-0.5 transition-colors duration-200 has-[:checked]:bg-primary">
                                <div className={`h-[27px] w-[27px] rounded-full bg-white shadow-md transform transition-transform duration-200 ${isDarkMode ? 'translate-x-[20px]' : 'translate-x-0'}`}></div>
                                <input
                                    className="hidden"
                                    type="checkbox"
                                    checked={isDarkMode}
                                    onChange={toggleTheme}
                                />
                            </label>
                        </div>
                    </div>

                    {/* Language Selector */}
                    <button
                        className="flex items-center gap-4 bg-white dark:bg-white/5 mx-4 mt-2 p-4 rounded-xl border border-gray-100 dark:border-white/10 shadow-sm transition-all active:scale-95 w-[92%]"
                        onClick={() => setShowLanguageModal(true)}
                    >
                        <div className="flex items-center gap-4 flex-1">
                            <div className="text-primary flex items-center justify-center rounded-lg bg-pink-100 dark:bg-primary/20 shrink-0 size-12">
                                <span className="material-symbols-outlined">language</span>
                            </div>
                            <div className="flex flex-col justify-center items-start text-left">
                                <p className="text-text-dark dark:text-white text-base font-medium leading-normal">{t('settings.language')}</p>
                                <p className="text-primary text-sm font-normal leading-tight">{(i18n.resolvedLanguage || i18n.language) === 'en' ? 'English' : ((i18n.resolvedLanguage || i18n.language) === 'es' ? 'Español' : 'עברית')}</p>
                            </div>
                        </div>
                        <div className="shrink-0 text-gray-400 dark:text-white/40">
                            <span className="material-symbols-outlined">chevron_right</span>
                        </div>
                    </button>

                    {/* AI Helper Configuration */}
                    <h3 className="text-text-dark dark:text-white text-lg font-bold leading-tight tracking-[-0.015em] px-4 pb-2 pt-6">{t('settings.aiCompanion')}</h3>

                    {/* AI Helper Toggle */}
                    <div className="flex items-center gap-4 bg-white dark:bg-white/5 mx-4 mt-2 p-4 rounded-xl border border-gray-100 dark:border-white/10 shadow-sm transition-colors">
                        <div className="flex items-center gap-4 flex-1">
                            <div className="text-purple-600 dark:text-purple-400 flex items-center justify-center rounded-lg bg-purple-100 dark:bg-purple-900/20 shrink-0 size-12">
                                <span className="material-symbols-outlined">smart_toy</span>
                            </div>
                            <div className="flex flex-col justify-center">
                                <p className="text-text-dark dark:text-white text-base font-medium leading-normal">{t('settings.aiWingman')}</p>
                                <p className="text-purple-600 dark:text-purple-400 text-sm font-normal leading-tight">{t('settings.aiWingmanDesc')}</p>
                            </div>
                        </div>
                        <div className="shrink-0" dir="ltr">
                            <label className="relative flex h-[31px] w-[51px] cursor-pointer items-center rounded-full border-none bg-gray-200 dark:bg-white/20 p-0.5 transition-colors duration-200 has-[:checked]:bg-primary">
                                <div className={`h-[27px] w-[27px] rounded-full bg-white shadow-md transform transition-transform duration-200 ${aiHelperEnabled ? 'translate-x-[20px]' : 'translate-x-0'}`}></div>
                                <input
                                    className="hidden"
                                    type="checkbox"
                                    checked={aiHelperEnabled}
                                    onChange={handleAiHelperToggle}
                                />
                            </label>
                        </div>
                    </div>

                    {/* Persona Selection */}
                    {aiHelperEnabled && (
                        <div className="flex flex-col gap-2 bg-white dark:bg-white/5 mx-4 mt-2 p-4 rounded-xl border border-gray-100 dark:border-white/10 shadow-sm transition-colors">
                            <p className="text-text-dark dark:text-white text-base font-medium leading-normal mb-2">{t('settings.choosePersonality')}</p>
                            <div className="grid grid-cols-2 gap-2">
                                {['icebreaker', 'escalation', 'closer', 'amplifier'].map((persona) => (
                                    <button
                                        key={persona}
                                        onClick={() => handlePersonaChange(persona)}
                                        className={`p-2 rounded-lg text-sm font-medium transition-all ${aiPersona === persona
                                            ? 'bg-primary text-white shadow-md'
                                            : 'bg-gray-100 dark:bg-white/10 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-white/20'
                                            }`}
                                    >
                                        {t(`ai.tones.${persona}`)}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Safe Zone Section - Developer Tools (Admins Only) */}
                    {user && user.email === 'placetodate1@gmail.com' && (
                        <>
                            <h3 className="text-text-dark dark:text-white text-lg font-bold leading-tight tracking-[-0.015em] px-4 pb-2 pt-8">{t('settings.developerTools')}</h3>

                            {/* Seed Database Button */}
                            <button
                                onClick={handleSeedDatabase}
                                disabled={loading}
                                className="flex items-center gap-4 bg-white dark:bg-white/5 mx-4 mt-2 p-4 rounded-xl border border-yellow-200 dark:border-yellow-900/40 shadow-sm transition-all active:scale-95 w-[92%]"
                            >
                                <div className="flex items-center gap-4 flex-1">
                                    <div className="text-yellow-600 dark:text-yellow-400 flex items-center justify-center rounded-lg bg-yellow-50 dark:bg-yellow-900/20 shrink-0 size-10">
                                        <span className="material-symbols-outlined">database</span>
                                    </div>
                                    <div className="flex flex-col justify-center text-left">
                                        <p className="text-text-dark dark:text-white text-base font-medium leading-normal">{t('settings.resetSeedData')}</p>
                                        <p className="text-yellow-600 dark:text-yellow-400 text-xs font-normal leading-tight">{t('settings.resetSeedDataDesc')}</p>
                                    </div>
                                </div>
                            </button>

                            {/* Add Dummy Users Button */}
                            <button
                                onClick={handleAddDummyUsers}
                                disabled={loading}
                                className="flex items-center gap-4 bg-white dark:bg-white/5 mx-4 mt-2 p-4 rounded-xl border border-blue-200 dark:border-blue-900/40 shadow-sm transition-all active:scale-95 w-[92%]"
                            >
                                <div className="flex items-center gap-4 flex-1">
                                    <div className="text-blue-600 dark:text-blue-400 flex items-center justify-center rounded-lg bg-blue-50 dark:bg-blue-900/20 shrink-0 size-10">
                                        <span className="material-symbols-outlined">group_add</span>
                                    </div>
                                    <div className="flex flex-col justify-center text-left">
                                        <p className="text-text-dark dark:text-white text-base font-medium leading-normal">{t('settings.addDummyUsers')}</p>
                                        <p className="text-blue-600 dark:text-blue-400 text-xs font-normal leading-tight">{t('settings.addDummyUsersDesc')}</p>
                                    </div>
                                </div>
                            </button>
                        </>
                    )}

                    {/* Account Actions Section */}
                    {/* Account Actions Section */}
                    <h3 className="text-text-dark dark:text-white text-lg font-bold leading-tight tracking-[-0.015em] px-4 pb-2 pt-8">{t('settings.accountActions')}</h3>

                    {/* Delete Account ListItem */}
                    <button
                        onClick={handleDeleteAccount}
                        className="flex items-center gap-4 bg-white dark:bg-white/5 mx-4 mt-2 p-4 rounded-xl border border-gray-100 dark:border-white/10 shadow-sm cursor-pointer active:bg-gray-50 dark:active:bg-white/10 transition-colors w-[92%]"
                    >
                        <div className="flex items-center gap-4 flex-1">
                            <div className="text-red-500 flex items-center justify-center rounded-lg bg-red-50 dark:bg-red-500/20 shrink-0 size-10">
                                <span className="material-symbols-outlined">delete</span>
                            </div>
                            <p className="text-red-500 text-base font-medium leading-normal">{t('settings.deleteAccount')}</p>
                        </div>
                    </button>

                    {/* Log Out Button */}
                    <div className="px-4 mt-auto pt-12 mb-6">
                        <button
                            onClick={handleLogout}
                            className="w-full bg-primary text-white font-bold py-4 rounded-full shadow-lg shadow-primary/20 active:scale-[0.98] transition-all hover:bg-primary/90"
                        >
                            {t('settings.logout')}
                        </button>
                        <p className="text-center text-xs text-gray-400 dark:text-gray-500 mt-4 font-medium uppercase tracking-widest">Version 2.4.1 (Build 109)</p>
                    </div>
                </div>

                <BottomNav />
            </div>
            {/* Delete Confirmation Modal */}
            {showDeleteModal && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity" onClick={() => setShowDeleteModal(false)}></div>
                    <div className="relative bg-white dark:bg-[#1e1e1e] rounded-3xl w-full max-w-sm p-6 shadow-2xl scale-100 transition-transform">
                        <div className="flex flex-col items-center text-center gap-4">
                            <div className="size-16 rounded-full bg-red-50 dark:bg-red-900/20 flex items-center justify-center mb-2">
                                <span className="material-symbols-outlined text-3xl text-red-500">warning</span>
                            </div>
                            <h3 className="text-xl font-bold text-text-dark dark:text-white">{t('settings.deleteAccountModal.title')}</h3>
                            <p className="text-gray-500 dark:text-gray-400 leading-relaxed">
                                {t('settings.deleteAccountModal.message')}
                            </p>
                            <div className="grid grid-cols-2 gap-3 w-full mt-2">
                                <button
                                    onClick={() => setShowDeleteModal(false)}
                                    className="py-3 rounded-2xl font-bold text-text-dark dark:text-white bg-gray-100 dark:bg-white/10 hover:bg-gray-200 dark:hover:bg-white/20 transition-colors"
                                >
                                    {t('settings.deleteAccountModal.cancel')}
                                </button>
                                <button
                                    onClick={confirmDelete}
                                    disabled={loading}
                                    className="py-3 rounded-2xl font-bold text-white bg-red-500 hover:bg-red-600 shadow-lg shadow-red-500/30 transition-all active:scale-95 disabled:opacity-70"
                                >
                                    {loading ? t('settings.deleteAccountModal.deleting') : t('settings.deleteAccountModal.confirm')}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
            {/* Language Selection Modal */}
            {showLanguageModal && (
                <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-4">
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity" onClick={() => setShowLanguageModal(false)}></div>
                    <div className="relative bg-white dark:bg-[#1e1e1e] rounded-t-3xl sm:rounded-3xl w-full max-w-sm p-6 shadow-2xl scale-100 transition-transform animate-in slide-in-from-bottom-10 sm:slide-in-from-bottom-0 sm:zoom-in-95 duration-200">
                        <div className="flex flex-col gap-4">
                            <div className="flex items-center justify-between mb-2">
                                <h3 className="text-xl font-bold text-text-dark dark:text-white">{t('settings.language')}</h3>
                                <button onClick={() => setShowLanguageModal(false)} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-white/10 transition-colors">
                                    <span className="material-symbols-outlined text-gray-500 dark:text-gray-400">close</span>
                                </button>
                            </div>

                            <div className="flex flex-col gap-2">
                                {[
                                    { code: 'en', label: 'English', flag: '🇺🇸' },
                                    { code: 'es', label: 'Español', flag: '🇪🇸' },
                                    { code: 'he', label: 'עברית', flag: '🇮🇱' }
                                ].map((lang) => (
                                    <button
                                        key={lang.code}
                                        onClick={() => {
                                            i18n.changeLanguage(lang.code);
                                            setShowLanguageModal(false);
                                        }}
                                        className={`flex items-center justify-between p-4 rounded-xl border transition-all ${i18n.language === lang.code
                                            ? 'bg-primary/10 border-primary text-primary'
                                            : 'bg-gray-50 dark:bg-white/5 border-transparent text-text-dark dark:text-white hover:bg-gray-100 dark:hover:bg-white/10'
                                            }`}
                                    >
                                        <div className="flex items-center gap-3">
                                            <span className="text-2xl">{lang.flag}</span>
                                            <span className="text-lg font-medium">{lang.label}</span>
                                        </div>
                                        {i18n.language === lang.code && (
                                            <span className="material-symbols-outlined text-primary">check_circle</span>
                                        )}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Settings;
