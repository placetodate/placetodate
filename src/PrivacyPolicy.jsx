import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

const PrivacyPolicy = () => {
    const { t } = useTranslation();
    return (
        <div className="bg-background-light text-[#1c0d16] min-h-screen p-8 font-display" dir="ltr">
            <div className="max-w-2xl mx-auto">
                <Link to="/" className="text-primary font-bold mb-6 inline-block hover:underline">{t('static.privacy.back', { lng: 'en' })}</Link>
                <h1 className="text-3xl font-bold mb-6">{t('static.privacy.title', { lng: 'en' })}</h1>
                <p className="mb-8 text-lg">{t('static.privacy.intro', { lng: 'en' })}</p>

                {t('static.privacy.sections', { returnObjects: true, lng: 'en' }).map((section, index) => (
                    <div key={index} className="mb-6">
                        <h2 className="text-xl font-bold mb-2">{section.title}</h2>
                        <p className="mb-4 text-text-main/80 leading-relaxed">{section.content}</p>
                    </div>
                ))}

                <p className="mt-8 text-text-muted text-sm">{t('static.privacy.lastUpdated', { lng: 'en' })}</p>
            </div>
        </div>
    );
};

export default PrivacyPolicy;
