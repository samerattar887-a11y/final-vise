import React, { createContext, useState, useContext, ReactNode, useCallback } from 'react';
import { useLanguage } from '../i18n/LanguageContext';
import { CloseIcon } from '../components/Icons';

interface ConfirmationModalState {
    isOpen: boolean;
    message: string;
    onConfirm: () => void;
}

interface ConfirmationModalContextType {
    showConfirmation: (message: string, onConfirm: () => void) => void;
}

const ConfirmationModalContext = createContext<ConfirmationModalContextType | null>(null);

export const useConfirmationModal = () => {
    const context = useContext(ConfirmationModalContext);
    if (!context) {
        throw new Error('useConfirmationModal must be used within a ConfirmationModalProvider');
    }
    return context;
};

export const ConfirmationModalProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const { t } = useLanguage();
    const [modalState, setModalState] = useState<ConfirmationModalState>({
        isOpen: false,
        message: '',
        onConfirm: () => {},
    });

    const showConfirmation = useCallback((message: string, onConfirm: () => void) => {
        setModalState({
            isOpen: true,
            message,
            onConfirm,
        });
    }, []);

    const handleConfirm = () => {
        modalState.onConfirm();
        handleClose();
    };

    const handleClose = () => {
        setModalState({ isOpen: false, message: '', onConfirm: () => {} });
    };

    return (
        <ConfirmationModalContext.Provider value={{ showConfirmation }}>
            {children}
            {modalState.isOpen && (
                <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-[101] p-4" role="dialog" aria-modal="true" aria-labelledby="confirmation-title">
                    <div className="bg-white rounded-lg w-full max-w-md shadow-xl text-black">
                        <header className="p-4 border-b flex justify-between items-center">
                            <h3 id="confirmation-title" className="text-lg font-bold">{t('confirmTitle')}</h3>
                            <button onClick={handleClose} aria-label={t('close')}><CloseIcon /></button>
                        </header>
                        <main className="p-6">
                            <p>{modalState.message}</p>
                        </main>
                        <footer className="p-4 bg-gray-50 border-t flex justify-end gap-3">
                            <button onClick={handleClose} className="px-4 py-2 bg-gray-200 text-black rounded-md hover:bg-gray-300">{t('cancel')}</button>
                            <button onClick={handleConfirm} className="px-6 py-2 bg-gray-800 text-white rounded-md hover:bg-gray-900">{t('confirm')}</button>
                        </footer>
                    </div>
                </div>
            )}
        </ConfirmationModalContext.Provider>
    );
};
