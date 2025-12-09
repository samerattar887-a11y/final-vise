
import React, { useState, useRef, useEffect } from 'react';
import { askGemini } from '../services/geminiService';
import { askOpenAI } from '../services/openaiService';
import { askDeepSearch } from '../services/deepsearchService';
import { useDb } from './Auth';
import { useBotSettings } from '../hooks/useSupabase';
import { ChatIcon, CloseIcon, SamerBotIcon, SendIcon } from './Icons';
import { useLanguage } from '../i18n/LanguageContext';

interface ChatbotProps {
    instructions: string;
    // New props to accept specific config
    provider?: 'google' | 'openai' | 'deepsearch' | 'none';
    apiKey?: string;
}

interface Message {
    sender: 'user' | 'bot';
    text: string;
}

const Chatbot: React.FC<ChatbotProps> = ({ instructions, provider: funnelProvider, apiKey: funnelApiKey }) => {
    const { t } = useLanguage();
    const { data: botSettings = { provider: 'none', ownerId: '' } } = useBotSettings();
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState<Message[]>([]);
    const [userInput, setUserInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    
    useEffect(() => {
        // Set initial message only once when the component mounts
        setMessages([{ sender: 'bot', text: t('chatbotWelcome') }]);
    }, [t]);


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

        const history = messages.reduce((acc, msg) => {
            if (msg.sender === 'user') {
                acc.push({ user: msg.text, model: '' });
            } else if (acc.length > 0) {
                acc[acc.length - 1].model = msg.text;
            }
            return acc;
        }, [] as { user: string; model: string }[]);

        let botResponseText: string;
        
        // PRIORITIZE FUNNEL SETTINGS, fallback to Global Settings
        const activeProvider = funnelProvider && funnelProvider !== 'none' ? funnelProvider : botSettings.provider;
        const activeApiKey = funnelApiKey || (
            activeProvider === 'google' ? botSettings.googleApiKey :
            activeProvider === 'openai' ? botSettings.openaiApiKey :
            activeProvider === 'deepsearch' ? botSettings.deepsearchApiKey : ''
        );

        try {
            switch (activeProvider) {
                case 'google':
                    if (!activeApiKey) {
                        botResponseText = t('chatbotApiKeyMissing', { provider: t('providerGoogleGemini') });
                    } else {
                        botResponseText = await askGemini(history, currentInput, instructions, activeApiKey);
                    }
                    break;
                case 'openai':
                    if (!activeApiKey) {
                        botResponseText = t('chatbotApiKeyMissing', { provider: t('providerOpenAI') });
                    } else {
                        botResponseText = await askOpenAI(history, currentInput, instructions, activeApiKey);
                    }
                    break;
                case 'deepsearch':
                    if (!activeApiKey) {
                        botResponseText = t('chatbotApiKeyMissing', { provider: t('providerDeepSearch') });
                    } else {
                        botResponseText = await askDeepSearch(history, currentInput, instructions, activeApiKey);
                    }
                    break;
                case 'none':
                default:
                    botResponseText = t('chatbotProviderNotConfigured');
            }
        } catch (error) {
            console.error("Error in chatbot send message:", error);
            botResponseText = t('errorNetwork');
        }
        
        setMessages(prev => [...prev, { sender: 'bot', text: botResponseText }]);
        setIsLoading(false);
    };

    return (
        <>
            <div className="fixed bottom-5 ltr:right-5 rtl:left-5 z-50">
                <button
                    onClick={() => setIsOpen(!isOpen)}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-full p-4 shadow-lg transition-transform transform hover:scale-110 chatbot-pulse"
                    aria-label={isOpen ? "Close Chat" : "Open Chat"}
                >
                    {isOpen ? <CloseIcon className="h-6 w-6" /> : <ChatIcon className="h-6 w-6" />}
                </button>
            </div>
            
             <div 
                className={`fixed bottom-24 ltr:right-5 rtl:left-5 z-40 w-full max-w-sm h-[32rem] flex flex-col transition-all duration-300 ease-in-out origin-bottom-right rtl:origin-bottom-left ${isOpen ? 'opacity-100 scale-100' : 'opacity-0 scale-95 pointer-events-none'}`}
            >
                <div className="bg-white border border-gray-300/50 rounded-2xl shadow-2xl flex flex-col h-full">
                    <header className="bg-gradient-to-br from-indigo-700 to-purple-800 text-white p-4 rounded-t-2xl flex items-center gap-4 flex-shrink-0">
                        <div className="relative">
                            <div className="w-12 h-12 rounded-full border-2 border-white bg-white/20 flex items-center justify-center">
                                <SamerBotIcon className="h-8 w-8"/>
                            </div>
                            <span className="absolute bottom-0 right-0 block h-3 w-3 rounded-full bg-green-400 border-2 border-indigo-700"></span>
                        </div>
                        <div>
                            <h3 className="font-bold text-lg">{t('chatbotHeader')}</h3>
                            <p className="text-xs text-purple-200">{t('chatbotOnlineStatus')}</p>
                        </div>
                    </header>
                    <main 
                        className="flex-1 p-4 overflow-y-auto"
                        style={{
                            backgroundImage: `radial-gradient(#e5e7eb 1px, transparent 1px)`,
                            backgroundSize: `16px 16px`
                        }}
                    >
                        <div className="flex flex-col space-y-3">
                            {messages.map((msg, index) => (
                                <div key={index} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                                    <div className={`max-w-xs px-4 py-3 rounded-2xl shadow-sm ${msg.sender === 'user' ? 'bg-blue-600 text-white rounded-br-lg' : 'bg-white text-black rounded-bl-lg border'}`}>
                                        <p className="text-sm leading-snug">{msg.text}</p>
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
                                className="flex-1 px-4 py-2 border border-gray-300 rounded-full bg-gray-100 text-black focus:ring-blue-500 focus:border-blue-500 transition"
                                disabled={isLoading}
                            />
                            <button type="submit" className="bg-blue-600 text-white w-10 h-10 flex items-center justify-center rounded-full hover:bg-blue-700 disabled:bg-blue-400 transition-colors flex-shrink-0" disabled={isLoading}>
                                <SendIcon className="h-5 w-5" />
                            </button>
                        </form>
                    </footer>
                </div>
            </div>
        </>
    );
};

export default Chatbot;
