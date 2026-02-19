import React, { useState, useEffect } from 'react';

const DiscoverFilters = ({ isOpen, onClose, filters, onApply }) => {
    // Local state for the modal
    const [localFilters, setLocalFilters] = useState(filters);

    // Sync local state when modal opens or parent filters change
    useEffect(() => {
        setLocalFilters(filters);
    }, [filters, isOpen]);

    const handleApply = () => {
        onApply(localFilters);
        onClose();
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center pointer-events-none">
            {/* Backdrop */}
            <div
                className="absolute inset-0 bg-black/60 backdrop-blur-sm pointer-events-auto transition-opacity animate-in fade-in duration-200"
                onClick={onClose}
            ></div>

            {/* Modal Content */}
            <div className="relative w-full max-w-sm bg-white dark:bg-[#1e1e1e] rounded-t-3xl sm:rounded-3xl p-6 shadow-2xl pointer-events-auto transform transition-transform animate-in slide-in-from-bottom-10 sm:slide-in-from-bottom-5 sm:zoom-in-95 duration-300">

                {/* Drag handle for mobile feel */}
                <div className="w-12 h-1.5 bg-gray-300 rounded-full mx-auto mb-6 sm:hidden"></div>

                <div className="flex items-center justify-between mb-6">
                    <h3 className="text-xl font-bold text-text-dark dark:text-white">Discovery Settings</h3>
                    <button
                        onClick={onClose}
                        className="p-1 rounded-full hover:bg-gray-100 dark:hover:bg-white/10 transition-colors"
                    >
                        <span className="material-symbols-outlined text-gray-500">close</span>
                    </button>
                </div>

                <div className="space-y-6">
                    {/* Age Range Section */}
                    <div>
                        <div className="flex items-center justify-between mb-3">
                            <label className="text-base font-bold text-dark-gray dark:text-gray-200">Age Range</label>
                            <span className="text-primary font-semibold text-sm">
                                {localFilters.ageMin} - {localFilters.ageMax}
                            </span>
                        </div>

                        <div className="flex items-center gap-4">
                            <div className="flex-1">
                                <label className="text-xs text-gray-400 mb-1 block">Min Age</label>
                                <input
                                    type="number"
                                    min="18"
                                    max="99"
                                    value={localFilters.ageMin}
                                    onChange={(e) => {
                                        const val = Math.max(18, Math.min(parseInt(e.target.value) || 18, 99));
                                        setLocalFilters(prev => ({ ...prev, ageMin: val }));
                                    }}
                                    className="w-full bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl px-3 py-2 text-center font-semibold text-dark-gray dark:text-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                                />
                            </div>
                            <div className="w-4 h-[2px] bg-gray-300 dark:bg-gray-600 mt-5"></div>
                            <div className="flex-1">
                                <label className="text-xs text-gray-400 mb-1 block">Max Age</label>
                                <input
                                    type="number"
                                    min="18"
                                    max="99"
                                    value={localFilters.ageMax}
                                    onChange={(e) => {
                                        const val = Math.max(18, Math.min(parseInt(e.target.value) || 18, 99));
                                        setLocalFilters(prev => ({ ...prev, ageMax: val }));
                                    }}
                                    className="w-full bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl px-3 py-2 text-center font-semibold text-dark-gray dark:text-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                                />
                            </div>
                        </div>
                    </div>

                    <hr className="border-gray-100 dark:border-white/10" />

                    {/* Display Settings */}
                    <div>
                        <label className="text-base font-bold text-dark-gray dark:text-gray-200 mb-3 block">Display</label>

                        <div className="flex items-center justify-between bg-gray-50 dark:bg-white/5 p-4 rounded-xl border border-gray-100 dark:border-white/10">
                            <div className="flex items-center gap-3">
                                <div className="size-10 rounded-full bg-blue-100 dark:bg-blue-900/20 flex items-center justify-center text-blue-600 dark:text-blue-400">
                                    <span className="material-symbols-outlined">fit_screen</span>
                                </div>
                                <div>
                                    <p className="font-semibold text-dark-gray dark:text-white">Full Screen Cards</p>
                                    <p className="text-xs text-gray-500 dark:text-gray-400">Expand cards to fill screen</p>
                                </div>
                            </div>

                            <label className="relative inline-flex items-center cursor-pointer">
                                <input
                                    type="checkbox"
                                    className="sr-only peer"
                                    checked={localFilters.isFullScreen}
                                    onChange={(e) => setLocalFilters(prev => ({ ...prev, isFullScreen: e.target.checked }))}
                                />
                                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-primary"></div>
                            </label>
                        </div>
                    </div>
                </div>

                <div className="mt-8">
                    <button
                        onClick={handleApply}
                        className="w-full bg-primary text-white py-4 rounded-2xl font-bold shadow-lg shadow-primary/25 active:scale-[0.98] transition-all hover:brightness-110"
                    >
                        Apply Settings
                    </button>
                    <button
                        onClick={onClose}
                        className="w-full text-gray-500 py-3 mt-2 font-semibold hover:text-gray-700 dark:hover:text-gray-300 transition-colors"
                    >
                        Cancel
                    </button>
                </div>
            </div>
        </div>
    );
};

export default DiscoverFilters;
