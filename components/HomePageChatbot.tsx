import React, { useState, useRef, useEffect, useCallback } from 'react';
import { HomePageBotSettings, Language, LocalizedString, User } from '../types';
import { useAuth, useDb } from './Auth';
import { useBotSettings } from '../hooks/useSupabase';
import { CloseIcon, MessageBotIcon, SendIcon, SamerBotIcon } from './Icons';
import { useLanguage } from '../i18n/LanguageContext';
import { askGemini } from '../services/geminiService';
import { askOpenAI } from '../services/openaiService';
import { askDeepSearch } from '../services/deepsearchService';

interface Message {
    sender: 'user' | 'bot';
    text: string;
}

const HomePageChatbot: React.FC<{ settings: HomePageBotSettings, owner?: User | null }> = ({ settings, owner }) => {
    const { language, t } = useLanguage();
    const { data: globalBotSettings = { provider: 'none', ownerId: '' } } = useBotSettings();
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState<Message[]>([]);
    const [userInput, setUserInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const getLocalizedString = useCallback((localizedString?: LocalizedString): string => {
        if (!localizedString) return '';
        return localizedString[language] || localizedString['ar'] || '';
    }, [language]);

    useEffect(() => {
        const welcome = getLocalizedString(settings.welcomeMessage);
        setMessages([{ sender: 'bot', text: welcome || t('chatbotWelcome') }]);
    }, [settings.welcomeMessage, getLocalizedString, t]);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(scrollToBottom, [messages]);

    const handleSendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!userInput.trim() || isLoading) return;

        const currentInput = userInput;
        setMessages(prev => [...prev, { sender: 'user', text: currentInput }]);
        setUserInput('');
        setIsLoading(true);

        const history = messages.slice(1).reduce((acc, msg) => {
            if (msg.sender === 'user') {
                acc.push({ user: msg.text, model: '' });
            } else if (acc.length > 0) {
                acc[acc.length - 1].model = msg.text;
            }
            return acc;
        }, [] as { user: string; model: string }[]);

        let botResponseText = '';
        const provider = settings.apiProvider;

        try {
            switch (provider) {
                case 'gemini':
                    const geminiInstructions = getLocalizedString(settings.geminiInstructions) || globalBotSettings.defaultInstructions || '';
                    // Use flattened key
                    const geminiApiKey = settings.geminiApiKey || globalBotSettings.googleApiKey || '';
                    if (!geminiApiKey) {
                        botResponseText = t('chatbotApiKeyMissing', { provider: 'Google Gemini' });
                    } else {
                        botResponseText = await askGemini(history, currentInput, geminiInstructions, geminiApiKey);
                    }
                    break;
                case 'openai':
                    const openaiInstructions = getLocalizedString(settings.openaiInstructions) || globalBotSettings.defaultInstructions || '';
                    // Use flattened key
                    const openaiApiKey = settings.openaiApiKey || globalBotSettings.openaiApiKey || '';
                    if (!openaiApiKey) {
                        botResponseText = t('chatbotApiKeyMissing', { provider: 'OpenAI' });
                    } else {
                        botResponseText = await askOpenAI(history, currentInput, openaiInstructions, openaiApiKey);
                    }
                    break;
                case 'deepsearch':
                    const deepsearchInstructions = getLocalizedString(settings.deepsearchInstructions) || globalBotSettings.defaultInstructions || '';
                    // Use flattened key
                    const deepsearchApiKey = settings.deepsearchApiKey || globalBotSettings.deepsearchApiKey || '';
                    if (!deepsearchApiKey) {
                        botResponseText = t('chatbotApiKeyMissing', { provider: 'DeepSearch' });
                    } else {
                        botResponseText = await askDeepSearch(history, currentInput, deepsearchInstructions, deepsearchApiKey);
                    }
                    break;
                case 'custom':
                     if (!settings.customApiUrl) {
                        botResponseText = t('botErrorApiGeneric');
                     } else {
                        const response = await fetch(settings.customApiUrl, {
                            method: 'POST',
                            headers: {
                                'Content-Type': 'application/json',
                                ...(settings.customApiAuthKey ? { 'Authorization': `Bearer ${settings.customApiAuthKey}` } : {})
                            },
                            body: JSON.stringify({
                                history: history,
                                message: currentInput
                            })
                        });
                        if (!response.ok) {
                             throw new Error(t('botCustomApiResError'));
                        }
                        const data = await response.json();
                        botResponseText = data.reply || t('botErrorApiGeneric');
                     }
                    break;
                default:
                    botResponseText = t('chatbotProviderNotConfigured');
            }
        } catch (error) {
            console.error("Error in homepage chatbot:", error);
            botResponseText = t('botErrorApiGeneric');
        }
        
        setMessages(prev => [...prev, { sender: 'bot', text: botResponseText }]);
        setIsLoading(false);
    };
    
    const botName = getLocalizedString(settings.name) || t('homeBotAskSamer');
    const avatarUrl = settings.avatarId;

    return (
        <>
            <div className="fixed bottom-5 ltr:left-5 rtl:right-5 z-50">
                <button
                    onClick={() => setIsOpen(!isOpen)}
                    className="bg-gray-800 hover:bg-black text-white rounded-full p-4 shadow-lg transition-transform transform hover:scale-110 chatbot-pulse"
                    aria-label={isOpen ? "Close Chat" : "Open Chat"}
                >
                    {isOpen ? <CloseIcon className="h-6 w-6" /> : <MessageBotIcon className="h-6 w-6" />}
                </button>
            </div>
            
            <div 
                className={`fixed bottom-24 ltr:left-5 rtl:right-5 z-40 w-full max-w-sm h-[32rem] flex flex-col transition-all duration-300 ease-in-out origin-bottom-left rtl:origin-bottom-right ${isOpen ? 'opacity-100 scale-100' : 'opacity-0 scale-95 pointer-events-none'}`}
            >
                <div className="bg-white border border-gray-300/50 rounded-2xl shadow-2xl flex flex-col h-full">
                    <header className="bg-gray-800 text-white p-4 rounded-t-2xl flex items-center gap-4 flex-shrink-0">
                        <div className="relative">
                           <div className="w-12 h-12 rounded-full bg-gray-600 flex items-center justify-center">
                                {avatarUrl ? <img src={avatarUrl} alt="Bot Avatar" className="w-full h-full rounded-full object-cover"/> : <SamerBotIcon className="h-7 w-7" />}
                           </div>
                            <span className="absolute bottom-0 right-0 block h-3 w-3 rounded-full bg-green-400 border-2 border-gray-800"></span>
                        </div>
                        <div>
                            <h3 className="font-bold text-lg">{botName}</h3>
                            <p className="text-xs text-gray-300">{t('chatbotOnlineStatus')}</p>
                        </div>
                    </header>
                    <main className="flex-1 p-4 overflow-y-auto bg-gray-100">
                        <div className="flex flex-col space-y-3">
                            {messages.map((msg, index) => (
                                <div key={index} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                                    <div className={`max-w-xs px-4 py-3 rounded-2xl shadow-sm ${msg.sender === 'user' ? 'bg-indigo-600 text-white rounded-br-lg' : 'bg-white text-black rounded-bl-lg border'}`}>
                                        <p className="text-sm leading-snug" dangerouslySetInnerHTML={{ __html: msg.text.replace(/\n/g, '<br />') }} />
                                    </div>
                                </div>
                            ))}
                            {isLoading && (
                                <div className="flex justify-start">
                                    <div className="bg-white text-black px-4 py-3 rounded-2xl rounded-bl-lg border shadow-sm">
                                        <div className="flex items-center gap-2">
                                            <span className="h-2 w-2 bg-gray-500 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
                                            <span className="h-2 w-2 bg-gray-500 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
                                            <span className="h-2 w-2 bg-gray-500 rounded-full animate-bounce"></span>
                                        </div>
                                    </div>
                                </div>
                            )}
                            <div ref={messagesEndRef} />
                        </div>
                    </main>
                    <footer className="p-3 border-t border-gray-200 bg-white rounded-b-2xl flex-shrink-0">
                        <form onSubmit={handleSendMessage} className="flex items-center gap-2">
                            <input
                                type="text"
                                value={userInput}
                                onChange={(e) => setUserInput(e.target.value)}
                                placeholder={t('chatbotInputPlaceholder')}
                                className="flex-1 px-4 py-2 border border-gray-300 rounded-full bg-gray-100 text-black focus:ring-indigo-500 focus:border-indigo-500 transition"
                                disabled={isLoading}
                            />
                            <button type="submit" className="bg-indigo-600 text-white w-10 h-10 flex items-center justify-center rounded-full hover:bg-indigo-700 disabled:bg-indigo-400 transition-colors flex-shrink-0" disabled={isLoading}>
                                <SendIcon className="h-5 w-5" />
                            </button>
                        </form>
                    </footer>
                </div>
            </div>
        </>
    );
};
export default HomePageChatbot;