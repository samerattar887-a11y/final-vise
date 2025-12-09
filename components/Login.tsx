
import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from './Auth';
import { useLoginPageSettings } from '../hooks/useSupabase';
import { SmartFunnelLogo, EyeIcon, EyeSlashIcon } from './Icons';
import { useLanguage } from '../i18n/LanguageContext';

const Login: React.FC = () => {
    // Component state
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const authMethods = useAuth();
    const navigate = useNavigate();
    const { t } = useLanguage();
    const { data: loginPageSettings = {}, isLoading: dbLoading } = useLoginPageSettings();
    
    useEffect(() => {
        if (authMethods.user) {
            navigate('/dashboard');
        }
    }, [authMethods.user, navigate]);

    const logoUrl = loginPageSettings.logoId;

    const handleLoginSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setIsLoading(true);

        const result = await authMethods.login(email, password);
        
        if (result.status === 'SUCCESS') {
            navigate('/dashboard');
        } else {
            setError(t(result.message || 'errorInvalidCredentials'));
            setIsLoading(false);
        }
    };

    // Define defaults and apply settings
    const title = loginPageSettings.title || t('loginTitle');
    const welcomeMessage = loginPageSettings.welcomeMessage || t('loginWelcome');

    if (dbLoading) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-slate-50">
                <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600"></div>
            </div>
        );
    }

    return (
        <div className="flex items-center justify-center min-h-screen p-4 relative overflow-hidden bg-slate-50">
            {/* Background Elements */}
            <div className="absolute top-0 left-0 w-full h-full overflow-hidden z-0">
                <div className="absolute top-[-10%] right-[-5%] w-[500px] h-[500px] rounded-full bg-purple-200/20 blur-[100px]"></div>
                <div className="absolute bottom-[-10%] left-[-5%] w-[500px] h-[500px] rounded-full bg-indigo-200/20 blur-[100px]"></div>
            </div>

            <div className="w-full max-w-md p-8 space-y-8 glass-card rounded-[32px] relative z-10 sm:p-10 border border-white/60 bg-white/70 shadow-2xl">
                <div className="text-center">
                    <div className="mx-auto h-24 w-24 flex items-center justify-center bg-white rounded-[24px] shadow-lg border border-slate-100 mb-6 transform rotate-3 hover:rotate-0 transition-transform duration-300">
                        {logoUrl ? (
                            <img src={logoUrl} alt="Logo" className="h-14 w-auto object-contain" />
                        ) : (
                            <SmartFunnelLogo className="h-14 w-14 text-indigo-600" />
                        )}
                    </div>
                    <h1 className="text-3xl font-black tracking-tight text-slate-900">
                        {title}
                    </h1>
                    <p className="mt-2 text-sm text-slate-500 font-medium">
                        {welcomeMessage}
                    </p>
                </div>

                <form className="space-y-6" onSubmit={handleLoginSubmit}>
                    <div className="space-y-4">
                        <div>
                            <input
                                id="email"
                                name="email"
                                type="email"
                                placeholder={t('usernamePlaceholder')}
                                required
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="w-full px-5 py-4 bg-white border border-slate-200 rounded-2xl text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-4 focus:ring-indigo-100 focus:border-indigo-500 transition-all shadow-sm"
                                disabled={isLoading}
                            />
                        </div>
                         <div className="relative">
                             <input
                                id="password"
                                name="password"
                                type={showPassword ? 'text' : 'password'}
                                placeholder={t('passwordPlaceholder')}
                                required
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full px-5 py-4 bg-white border border-slate-200 rounded-2xl text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-4 focus:ring-indigo-100 focus:border-indigo-500 transition-all shadow-sm"
                                disabled={isLoading}
                            />
                            <button
                              type="button"
                              onClick={() => setShowPassword(!showPassword)}
                              className="absolute inset-y-0 ltr:right-0 rtl:left-0 px-4 flex items-center text-slate-400 hover:text-indigo-600 focus:outline-none transition-colors"
                              aria-label={showPassword ? "Hide password" : "Show password"}
                            >
                              {showPassword ? <EyeSlashIcon className="w-5 h-5"/> : <EyeIcon className="w-5 h-5"/>}
                            </button>
                        </div>
                    </div>
                    
                    {error && (
                        <div className="text-sm text-red-600 text-center bg-red-50 p-3 rounded-xl border border-red-100 font-medium flex items-center justify-center gap-2">
                            <span className="w-1.5 h-1.5 bg-red-500 rounded-full"></span>
                            {error}
                        </div>
                    )}
                    <div>
                         <button
                            type="submit"
                            disabled={isLoading}
                            className="w-full flex justify-center py-4 px-4 border border-transparent rounded-2xl shadow-xl shadow-indigo-200 text-base font-bold text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-70 disabled:shadow-none transition-all transform hover:-translate-y-1"
                        >
                            {isLoading ? (
                                <div className="flex items-center gap-2">
                                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                    <span>{t('loggingIn')}</span>
                                </div>
                            ) : t('loginButton')}
                        </button>
                    </div>
                </form>
                
                 <div className="mt-6 pt-6 border-t border-slate-100 text-center">
                    <Link to="/" className="text-sm font-bold text-slate-400 hover:text-indigo-600 transition-colors">
                        {t('backToHome')}
                    </Link>
                </div>
            </div>
        </div>
    );
};

export default Login;
