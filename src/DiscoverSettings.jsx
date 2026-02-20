import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import BottomNav from './BottomNav';

const DiscoverSettings = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();

    // Default settings
    const defaultSettings = {
        ageMin: 18,
        ageMax: 50,
        isFullScreen: false
    };

    // Load from localStorage or use defaults
    const [settings, setSettings] = useState(() => {
        const saved = localStorage.getItem('discovery_settings');
        return saved ? JSON.parse(saved) : defaultSettings;
    });

    // Save to localStorage whenever settings change
    useEffect(() => {
        localStorage.setItem('discovery_settings', JSON.stringify(settings));
    }, [settings]);

    const handleAgeChange = (type, value) => {
        const val = Math.max(18, Math.min(parseInt(value) || 18, 99));
        setSettings(prev => ({ ...prev, [type]: val }));
    };

    const toggleFullScreen = () => {
        setSettings(prev => ({ ...prev, isFullScreen: !prev.isFullScreen }));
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
                    <h2 className="text-text-dark dark:text-white text-lg font-bold leading-tight tracking-tight flex-1 text-center">{t('discover.settingsTitle')}</h2>
                    <div className="size-10"></div>
                </div>

                <div className="flex flex-col flex-1 pb-24">
                    {/* Filters Section */}
                    <h3 className="text-text-dark dark:text-white text-lg font-bold leading-tight tracking-[-0.015em] px-4 pb-2 pt-6">{t('discover.filters')}</h3>

                    {/* Age Range Filter */}
                    <div className="bg-white dark:bg-white/5 mx-4 mt-2 p-4 rounded-xl border border-gray-100 dark:border-white/10 shadow-sm transition-colors">
                        <div className="flex items-center justify-between mb-4">
                            <div className="flex items-center gap-4">
                                <div className="text-primary flex items-center justify-center rounded-lg bg-pink-100 dark:bg-primary/20 shrink-0 size-12">
                                    <span className="material-symbols-outlined">group</span>
                                </div>
                                <div>
                                    <p className="text-text-dark dark:text-white text-base font-medium leading-normal">{t('discover.ageRange')}</p>
                                    <p className="text-primary text-sm font-normal leading-tight">{t('discover.filterByAge')}</p>
                                </div>
                            </div>
                            <span className="text-primary font-bold">{settings.ageMin} - {settings.ageMax}</span>
                        </div>

                        <div className="flex items-center gap-4 mt-2">
                            <div className="flex-1">
                                <label className="text-xs text-gray-400 dark:text-gray-500 mb-1 block uppercase font-bold tracking-wider">{t('discover.minAge')}</label>
                                <input
                                    type="number"
                                    value={settings.ageMin}
                                    onChange={(e) => handleAgeChange('ageMin', e.target.value)}
                                    className="w-full bg-gray-50 dark:bg-white/10 border border-gray-200 dark:border-white/10 rounded-xl px-3 py-3 text-center font-bold text-dark-gray dark:text-white focus:ring-2 focus:ring-primary/50 focus:border-primary outline-none transition-all"
                                />
                            </div>
                            <div className="w-4 h-[2px] bg-gray-300 dark:bg-gray-600 mt-5"></div>
                            <div className="flex-1">
                                <label className="text-xs text-gray-400 dark:text-gray-500 mb-1 block uppercase font-bold tracking-wider">{t('discover.maxAge')}</label>
                                <input
                                    type="number"
                                    value={settings.ageMax}
                                    onChange={(e) => handleAgeChange('ageMax', e.target.value)}
                                    className="w-full bg-gray-50 dark:bg-white/10 border border-gray-200 dark:border-white/10 rounded-xl px-3 py-3 text-center font-bold text-dark-gray dark:text-white focus:ring-2 focus:ring-primary/50 focus:border-primary outline-none transition-all"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Display Section */}
                    <h3 className="text-text-dark dark:text-white text-lg font-bold leading-tight tracking-[-0.015em] px-4 pb-2 pt-8">{t('discover.display')}</h3>

                    {/* Full Screen Toggle */}
                    <div className="flex items-center gap-4 bg-white dark:bg-white/5 mx-4 mt-2 p-4 rounded-xl border border-gray-100 dark:border-white/10 shadow-sm transition-colors">
                        <div className="flex items-center gap-4 flex-1">
                            <div className="text-blue-500 flex items-center justify-center rounded-lg bg-blue-50 dark:bg-blue-900/20 shrink-0 size-12">
                                <span className="material-symbols-outlined">fit_screen</span>
                            </div>
                            <div className="flex flex-col justify-center">
                                <p className="text-text-dark dark:text-white text-base font-medium leading-normal">{t('discover.fullScreen')}</p>
                                <p className="text-blue-500 dark:text-blue-400 text-sm font-normal leading-tight">{t('discover.immersiveView')}</p>
                            </div>
                        </div>
                        <div className="shrink-0" dir="ltr">
                            <label className="relative flex h-[31px] w-[51px] cursor-pointer items-center rounded-full border-none bg-gray-200 dark:bg-white/20 p-0.5 transition-colors duration-200 has-[:checked]:bg-primary">
                                <div className={`h-[27px] w-[27px] rounded-full bg-white shadow-md transform transition-transform duration-200 ${settings.isFullScreen ? 'translate-x-[20px]' : 'translate-x-0'}`}></div>
                                <input
                                    className="hidden"
                                    type="checkbox"
                                    checked={settings.isFullScreen}
                                    onChange={toggleFullScreen}
                                />
                            </label>
                        </div>
                    </div>
                </div>

                <BottomNav />
            </div>
        </div>
    );
};

export default DiscoverSettings;
