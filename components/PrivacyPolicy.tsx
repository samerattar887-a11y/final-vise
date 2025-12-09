
import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../i18n/LanguageContext';
import { SmartFunnelLogo } from './Icons';

const PrivacyPolicy: React.FC = () => {
    const { t, language } = useLanguage();

    const Section: React.FC<{ titleKey: string; children: React.ReactNode }> = ({ titleKey, children }) => (
        <div className="mb-8">
            <h2 className="text-2xl font-bold mb-3 text-gray-800 border-b pb-2">{t(titleKey)}</h2>
            <div className="text-gray-700 leading-relaxed space-y-4">
                {children}
            </div>
        </div>
    );
    
    const ParagraphSection: React.FC<{ titleKey: string; textKey: string }> = ({ titleKey, textKey }) => {
        const content = t(textKey);
        return (
            <Section titleKey={titleKey}>
                {content.split('\n').map((paragraph, index) => (
                    <p key={index} className="whitespace-pre-line">{paragraph}</p>
                ))}
            </Section>
        );
    };

    const ListSection: React.FC<{ titleKey: string; listKey: string }> = ({ titleKey, listKey }) => {
        const items = t(listKey).split('\n');
        return (
            <Section titleKey={titleKey}>
                <ul className="list-disc space-y-2 ltr:pl-5 rtl:pr-5">
                    {items.map((item, index) => <li key={index}>{item.startsWith('- ') ? item.substring(2) : item}</li>)}
                </ul>
            </Section>
        )
    };
    
    const currentDate = new Date().toLocaleDateString(language === 'en' ? 'en-US' : 'ar-EG', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
    });

    return (
        <div className="bg-gray-100 min-h-screen py-8 px-4 sm:px-6 lg:px-8">
            <div className="max-w-4xl mx-auto bg-white p-8 rounded-lg shadow-md">
                <div className="text-center mb-8">
                    <SmartFunnelLogo className="mx-auto h-20 w-20" />
                    <h1 className="text-4xl font-bold mt-4 text-gray-900">{t('privacyPolicyTitle')}</h1>
                    <p className="text-sm text-gray-500 mt-2">{t('privacyPolicyLastUpdated', {date: currentDate})}</p>
                </div>
                
                <ParagraphSection titleKey="" textKey="privacyPolicyIntro" />
                
                <Section titleKey="privacyPolicyInfoWeCollectTitle">
                    {t('privacyPolicyInfoYouProvide').split('\n').map((line, i) => {
                        if (line.startsWith('**')) {
                            return <p key={i} className="font-bold mt-4">{line.substring(2, line.length - 2)}</p>;
                        }
                        return <p key={i}>{line}</p>;
                    })}
                     {t('privacyPolicyInfoWeCollectAutomatically').split('\n').map((line, i) => {
                        if (line.startsWith('**')) {
                            return <p key={i} className="font-bold mt-4">{line.substring(2, line.length - 2)}</p>;
                        }
                        return <p key={i}>{line}</p>;
                    })}
                </Section>

                <ListSection titleKey="privacyPolicyHowWeUseInfoTitle" listKey="privacyPolicyHowWeUseInfoList" />
                <ParagraphSection titleKey="privacyPolicyHowWeShareInfoTitle" textKey="privacyPolicyHowWeShareInfoList" />
                <ParagraphSection titleKey="privacyPolicyDataSecurityTitle" textKey="privacyPolicyDataSecurityText" />
                <ParagraphSection titleKey="privacyPolicyDataRetentionTitle" textKey="privacyPolicyDataRetentionText" />
                <ParagraphSection titleKey="privacyPolicyYourRightsTitle" textKey="privacyPolicyYourRightsText" />
                <ParagraphSection titleKey="privacyPolicyChildrensPrivacyTitle" textKey="privacyPolicyChildrensPrivacyText" />
                <ParagraphSection titleKey="privacyPolicyChangesTitle" textKey="privacyPolicyChangesText" />
                <ParagraphSection titleKey="privacyPolicyContactTitle" textKey="privacyPolicyContactText" />

                <div className="text-center mt-10">
                    <Link to="/" className="inline-block bg-indigo-600 text-white font-bold py-3 px-6 rounded-lg hover:bg-indigo-700 transition-colors">
                        {t('backToHome')}
                    </Link>
                </div>
            </div>
        </div>
    );
};

export default PrivacyPolicy;
