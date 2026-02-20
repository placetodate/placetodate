import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';

const AiSuggestionDialog = ({ isOpen, onClose, initialText, onAccept, onRegenerateTone }) => {
    const { t, i18n } = useTranslation();
    const [text, setText] = useState(initialText);
    const [isRegenerating, setIsRegenerating] = useState(false);

    useEffect(() => {
        setText(initialText);
    }, [initialText]);

    if (!isOpen) return null;

    // Helper to highlight placeholders in the textarea
    // Since textarea doesn't support rich text, we rely on the user seeing the [brackets]
    // A more advanced version could use a contentEditable div, but for stability, textarea is safer for now.

    const handleToneClick = async (tone) => {
        setIsRegenerating(true);
        await onRegenerateTone(tone);
        setIsRegenerating(false);
    };

    const tones = ['icebreaker', 'escalation', 'closer', 'amplifier'];

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity" onClick={onClose}></div>
            <div className="relative bg-white rounded-3xl w-full max-w-md p-6 shadow-2xl scale-100 transition-transform flex flex-col items-center animate-in zoom-in duration-200">

                <div className="w-full flex justify-between items-center mb-4">
                    <h3 className="text-xl font-bold text-black flex items-center gap-2">
                        <span className="material-symbols-outlined text-purple-600">smart_toy</span>
                        {t('ai.suggestionTitle')}
                    </h3>
                    <button onClick={onClose} className="p-1 rounded-full hover:bg-gray-100 transition-colors">
                        <span className="material-symbols-outlined text-gray-400">close</span>
                    </button>
                </div>

                <p className="text-sm text-black mb-4 w-full text-start">
                    {t('ai.instructions')}
                </p>

                <div className="w-full relative mb-4">
                    <textarea
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                        className="w-full h-32 p-4 bg-gray-50 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all resize-none text-base text-black leading-relaxed"
                        placeholder={t('ai.loading')}
                    />
                    {isRegenerating && (
                        <div className="absolute inset-0 bg-white/50 backdrop-blur-[1px] flex items-center justify-center rounded-2xl">
                            <div className="size-8 border-4 border-purple-600 border-t-transparent rounded-full animate-spin"></div>
                        </div>
                    )}
                </div>

                <div className="w-full mb-6">
                    <p className="text-xs font-bold text-black uppercase tracking-wider mb-2">{t('ai.changeTone')}</p>
                    <div className="flex flex-wrap gap-2">
                        {tones.map(tone => (
                            <button
                                key={tone}
                                onClick={() => handleToneClick(tone)}
                                disabled={isRegenerating}
                                className="px-3 py-1.5 rounded-full bg-purple-50 text-purple-700 text-sm font-medium border border-purple-100 hover:bg-purple-100 active:scale-95 transition-all disabled:opacity-50"
                            >
                                {t(`ai.tones.${tone}`)}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="w-full flex gap-3">
                    <button
                        onClick={onClose}
                        className="flex-1 py-3 text-black font-bold hover:bg-gray-50 rounded-xl transition-colors"
                    >
                        {t('common.cancel')}
                    </button>
                    <button
                        onClick={() => onAccept(text)}
                        className="flex-[2] py-3 bg-primary text-white font-bold rounded-xl shadow-lg shadow-primary/20 hover:bg-primary-dark active:scale-[0.98] transition-all flex items-center justify-center gap-2"
                    >
                        <span className="material-symbols-outlined">check</span>
                        {t('ai.useResponse')}
                    </button>
                </div>

            </div>
        </div>
    );
};

export default AiSuggestionDialog;
