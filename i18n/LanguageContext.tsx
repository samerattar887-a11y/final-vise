
import React, { createContext, useState, useContext, ReactNode, useCallback, useEffect } from 'react';
import { Language } from '../types';
import { translations } from './translations';

interface LanguageContextType {
    language: Language;
    setLanguage: (language: Language) => void;
    t: (key: string, params?: Record<string, string>) => string;
    dir: 'rtl' | 'ltr';
}

const LanguageContext = createContext<LanguageContextType | null>(null);

export const useLanguage = () => {
    const context = useContext(LanguageContext);
    if (!context) {
        throw new Error('useLanguage must be used within a LanguageProvider');
    }
    return context;
};

export const LanguageProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    // Force Arabic language
    const language: Language = 'ar';
    const dir = 'rtl';

    useEffect(() => {
        document.documentElement.lang = 'ar';
        document.documentElement.dir = 'rtl';
    }, []);

    const setLanguage = (lang: Language) => {
        // Disabled
        console.log('Language switching is disabled. System forced to Arabic.');
    };

    const t = useCallback((key: string, params?: Record<string, string>): string => {
        // Always fetch from 'ar', fallback to the key itself if missing
        let translation = translations['ar']?.[key] || key;
        
        if (params) {
            Object.keys(params).forEach(paramKey => {
                translation = translation.replace(`{${paramKey}}`, params[paramKey]);
            });
        }

        return translation;
    }, []);

    return (
        <LanguageContext.Provider value={{ language, setLanguage, t, dir }}>
            {children}
        </LanguageContext.Provider>
    );
};

export type { Language };
