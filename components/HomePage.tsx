
import React, { useState, useCallback, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useDb } from './Auth';
import { useHomePageSettings, useHomePageBotSettings } from '../hooks/useSupabase';
import { useLanguage } from '../i18n/LanguageContext';
import { SmartFunnelLogo, WhatsAppIcon, CheckCircleIcon, ChevronDownIcon, QuoteIcon, MenuIcon, CloseIcon } from './Icons';
import LanguageSwitcher from './LanguageSwitcher';
import { LocalizedString, LocalizedStringArray, Language, PricingPlan, FAQItem, Feature, TrustedByLogo, HowItWorksStep, Testimonial, HomePageSettings, HomePageBotSettings } from '../types';
import { DynamicIcon } from './Icons';
import HomePageChatbot from './HomePageChatbot';

const useIntersectionObserver = (options: IntersectionObserverInit) => {
    const [elements, setElements] = useState<Element[]>([]);
    const [entries, setEntries] = useState<IntersectionObserverEntry[]>([]);

    const observer = useRef<IntersectionObserver | null>(null);

    useEffect(() => {
        if (elements.length > 0) {
            observer.current = new IntersectionObserver(ioEntries => {
                setEntries(ioEntries);
            }, options);

            elements.forEach(element => observer.current?.observe(element));
        }

        return () => {
            if (observer.current) {
                observer.current.disconnect();
            }
        };
    }, [elements, options]);

    return [observer.current, setElements, entries] as const;
};


const Reveal: React.FC<{ children: React.ReactNode; className?: string, delay?: number }> = ({ children, className, delay = 0 }) => {
    const ref = useRef<HTMLDivElement>(null);
    const [isVisible, setIsVisible] = useState(false);

    const onScreen = useIntersectionObserver({ threshold: 0.1, rootMargin: '0px 0px -50px 0px' });
    const setRefs = onScreen[1];
    const visibleEntries = onScreen[2];

    useEffect(() => {
        if(ref.current) setRefs([ref.current]);
    }, [setRefs]);
    
    useEffect(() => {
        const currentRef = ref.current;
        const entry = visibleEntries.find(e => e.target === currentRef);
        if (entry?.isIntersecting) {
            setIsVisible(true);
        }
    }, [visibleEntries]);

    return (
        <div ref={ref} className={`${className || ''} reveal ${isVisible ? 'visible' : ''}`} style={{ transitionDelay: `${delay}ms`}}>
            {children}
        </div>
    );
};


const Header = () => {
    const { t } = useLanguage();
    const [isMenuOpen, setIsMenuOpen] = useState(false);

    const navLinks = [
        { href: '#home', labelKey: 'navHome' },
        { href: '#about', labelKey: 'navAbout' },
        { href: '#features', labelKey: 'navFeatures' },
        { href: '#how-it-works', labelKey: 'navHowItWorks' },
        { href: '#pricing', labelKey: 'navPricing' },
        { href: '#faq', labelKey: 'navFAQ' },
        { href: '#contact', labelKey: 'navContact' },
    ];

    const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
        e.preventDefault();
        const targetId = e.currentTarget.getAttribute('href');
        if (targetId) {
            const element = document.querySelector(targetId);
            if (element) {
                element.scrollIntoView({ behavior: 'smooth' });
            }
        }
        if (isMenuOpen) {
            setIsMenuOpen(false);
        }
    };


    return (
        <header className="sticky top-0 z-50 glass-header transition-all duration-300">
            <div className="container mx-auto px-4 md:px-6 py-4 flex justify-between items-center relative">
                <Link to="/" className="flex items-center gap-2 z-50">
                    <SmartFunnelLogo className="h-8 w-8 md:h-10 md:w-10"/>
                    <span className="text-lg md:text-xl font-bold text-gray-900 tracking-tight">Smart AI</span>
                </Link>
                
                {/* Desktop Nav */}
                <nav className="hidden lg:flex items-center gap-8">
                    {navLinks.map(link => (
                        <a key={link.href} href={link.href} onClick={handleNavClick} className="text-gray-600 hover:text-indigo-600 font-medium transition-colors text-sm">
                            {t(link.labelKey)}
                        </a>
                    ))}
                </nav>

                <div className="flex items-center gap-3 z-50">
                     <LanguageSwitcher />
                     <Link to="/login" className="bg-gray-800 text-white px-4 py-2 rounded-lg font-semibold hover:bg-gray-900 transition-colors hidden sm:inline-block btn-primary text-sm shadow-sm">
                        {t('login')}
                    </Link>
                    <button 
                        className="lg:hidden p-2 text-gray-600 bg-gray-100 rounded-md hover:bg-gray-200 transition-colors" 
                        onClick={() => setIsMenuOpen(!isMenuOpen)}
                        aria-label="Toggle Menu"
                    >
                        {isMenuOpen ? <CloseIcon className="w-6 h-6" /> : <MenuIcon className="w-6 h-6" />}
                    </button>
                </div>
            </div>
            
             {/* Mobile Menu Dropdown */}
             <div className={`lg:hidden absolute top-full left-0 w-full bg-white/95 backdrop-blur-xl border-b border-gray-100 shadow-xl transition-all duration-300 origin-top transform ${isMenuOpen ? 'scale-y-100 opacity-100 visible' : 'scale-y-0 opacity-0 invisible'}`}>
                <div className="flex flex-col p-4 space-y-2 max-h-[80vh] overflow-y-auto">
                    {navLinks.map(link => (
                        <a key={link.href} href={link.href} onClick={handleNavClick} className="block px-4 py-3 text-gray-800 hover:bg-indigo-50 hover:text-indigo-600 rounded-lg font-bold text-base transition-colors border-b border-gray-50 last:border-0">{t(link.labelKey)}</a>
                    ))}
                    <div className="border-t border-gray-100 my-2 pt-4">
                        <Link to="/login" className="block w-full text-center bg-gray-900 text-white px-4 py-3 rounded-xl font-bold hover:bg-black transition-colors shadow-md">
                            {t('login')}
                        </Link>
                    </div>
                </div>
             </div>
        </header>
    );
};

const Hero: React.FC<{ title: string, subtitle: string, buttonText: string, features: Feature[], getLocalizedString: (ls: LocalizedString) => string }> = ({ title, subtitle, buttonText, features, getLocalizedString }) => {
    return (
        <section id="home" className="relative hero-gradient-bg py-12 md:py-28 px-4 md:px-6 overflow-hidden">
            <div className="container mx-auto grid lg:grid-cols-2 gap-8 md:gap-12 items-center relative z-10">
                <div className="text-center lg:text-start animate-fade-in-up pt-8 lg:pt-0">
                    <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-gray-900 leading-tight tracking-tight font-cairo-800">
                        {title}
                    </h1>
                    <p className="mt-4 md:mt-6 text-base md:text-xl text-gray-700 max-w-xl mx-auto lg:mx-0 font-cairo-500 leading-relaxed" style={{ animationDelay: '0.2s' }}>
                        {subtitle}
                    </p>
                    <a href="#pricing" className="mt-8 md:mt-10 inline-block bg-indigo-600 text-white px-8 md:px-10 py-3 md:py-4 rounded-xl font-bold text-base md:text-lg btn-primary shadow-lg hover:shadow-xl transition-all transform hover:-translate-y-1" style={{ animationDelay: '0.4s' }}>
                        {buttonText}
                    </a>
                </div>
                <div className="hidden lg:flex items-center justify-center animate-fade-in-up" style={{ animationDelay: '0.3s' }}>
                     <div className="relative w-[350px] h-[400px]">
                        {features.slice(0, 3).map((feature, index) => (
                             <Reveal key={feature.id} delay={index * 200}>
                                <div className={`absolute bg-white p-4 rounded-2xl shadow-lg border border-gray-100 w-64 transition-transform hover:scale-105 ${index === 0 ? 'top-0 left-0' : index === 1 ? 'top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-10 scale-110 shadow-2xl border-indigo-100' : 'bottom-0 right-0'}`}>
                                    <div className="flex items-center gap-3">
                                        <div className="bg-indigo-100 p-2 rounded-full shrink-0">
                                            <DynamicIcon name={feature.icon} className="h-6 w-6 text-indigo-500" />
                                        </div>
                                        <h3 className="text-md font-bold text-gray-900 leading-tight">{getLocalizedString(feature.title)}</h3>
                                    </div>
                                    <p className="text-xs text-gray-600 leading-snug mt-2">{getLocalizedString(feature.description)}</p>
                                </div>
                             </Reveal>
                        ))}
                    </div>
                </div>
            </div>
        </section>
    );
}

const TrustedBy: React.FC<{title: string, logos: TrustedByLogo[]}> = ({title, logos}) => {
    if(!logos || logos.length === 0) return null;
    return (
        <div className="bg-white py-10 md:py-12 border-b border-gray-50">
            <div className="container mx-auto px-4 md:px-6">
                <p className="text-center font-semibold text-gray-500 mb-6 text-sm md:text-base">{title}</p>
                <div className="flex justify-center items-center gap-6 md:gap-12 flex-wrap trusted-by-logos opacity-70 grayscale hover:grayscale-0 transition-all duration-500">
                    {logos.map(logo => (
                        <img key={logo.id} src={logo.logoUrl} alt={logo.name} className="h-8 md:h-10 object-contain max-w-[100px] md:max-w-[150px]" />
                    ))}
                </div>
            </div>
        </div>
    )
}

const About: React.FC<{ title: string, description: string }> = ({ title, description }) => (
    <section id="about" className="py-16 md:py-24 px-4 md:px-6 bg-gray-50">
        <div className="container mx-auto text-center max-w-4xl">
            <Reveal>
                <h2 className="text-2xl md:text-4xl font-bold text-gray-900 mb-4 font-cairo-700">{title}</h2>
                <p className="text-base md:text-lg text-gray-700 font-cairo-500 leading-relaxed">
                    {description}
                </p>
            </Reveal>
        </div>
    </section>
);

const Features: React.FC<{ title: string, items: Feature[], getLocalizedString: (ls: LocalizedString) => string }> = ({ title, items, getLocalizedString }) => {
    if (!items || items.length === 0) return null;
    return (
        <section id="features" className="py-16 md:py-24 px-4 md:px-6 bg-white">
            <div className="container mx-auto">
                <div className="text-center mb-12 md:mb-16">
                     <Reveal>
                        <h2 className="text-2xl md:text-4xl font-bold text-gray-900 mb-4 font-cairo-700">{title}</h2>
                     </Reveal>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
                    {items.map((service, index) => (
                         <Reveal key={service.id} delay={index * 100} className="glowing-card-container h-full">
                             <div className="bg-white p-6 md:p-8 rounded-2xl text-center shadow-lg border border-gray-100 h-full glowing-card flex flex-col items-center hover:-translate-y-1 transition-transform duration-300">
                                <div className="inline-flex items-center justify-center h-14 w-14 md:h-16 md:w-16 rounded-full bg-indigo-50 mb-5 text-indigo-600 shadow-sm">
                                    <DynamicIcon name={service.icon} className="h-7 w-7 md:h-8 md:w-8" />
                                </div>
                                <h3 className="text-lg md:text-xl font-bold text-gray-900 mb-3 font-cairo-700">{getLocalizedString(service.title)}</h3>
                                <p className="text-gray-600 font-cairo-500 leading-relaxed text-sm md:text-base">{getLocalizedString(service.description)}</p>
                            </div>
                         </Reveal>
                    ))}
                </div>
            </div>
        </section>
    );
};

const HowItWorks: React.FC<{title: string; subtitle: string; steps: HowItWorksStep[]; getLocalizedString: (ls: LocalizedString) => string}> = ({ title, subtitle, steps, getLocalizedString }) => {
    if (!steps || steps.length === 0) return null;
    return (
        <section id="how-it-works" className="py-16 md:py-24 px-4 md:px-6 bg-gray-50 overflow-hidden">
            <div className="container mx-auto">
                <div className="text-center mb-12 md:mb-16">
                    <Reveal>
                        <h2 className="text-2xl md:text-4xl font-bold text-gray-900 mb-4 font-cairo-700">{title}</h2>
                        <p className="text-base md:text-lg text-gray-700 max-w-3xl mx-auto font-cairo-500 leading-relaxed">{subtitle}</p>
                    </Reveal>
                </div>
                <div className="max-w-3xl mx-auto space-y-8 md:space-y-0">
                    {steps.map((step, index) => (
                        <Reveal key={step.id} className="relative md:rtl:pr-12 md:ltr:pl-12 md:pb-10 timeline-item last:pb-0">
                            <div className="hidden md:block absolute top-0 rtl:right-0 ltr:left-0 transform -translate-x-1/2 rtl:translate-x-1/2">
                                <div className="flex items-center justify-center w-10 h-10 md:w-12 md:h-12 rounded-full bg-indigo-600 text-white font-bold text-lg md:text-xl shadow-md z-10 relative">
                                    {index + 1}
                                </div>
                            </div>
                            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow relative">
                                <div className="md:hidden absolute -top-4 right-4 w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center font-bold shadow-sm border-2 border-white">
                                    {index + 1}
                                </div>
                                <div className="flex items-center gap-3 mb-3">
                                    <DynamicIcon name={step.icon} className="h-6 w-6 text-indigo-600" />
                                    <h3 className="text-lg md:text-xl font-bold text-gray-900 font-cairo-700">{getLocalizedString(step.title)}</h3>
                                </div>
                                <p className="text-gray-600 font-cairo-500 leading-relaxed text-sm md:text-base">{getLocalizedString(step.description)}</p>
                            </div>
                        </Reveal>
                    ))}
                </div>
            </div>
        </section>
    );
};

const DashboardPreview: React.FC<{title: string, subtitle: string, imageUrl: string}> = ({ title, subtitle, imageUrl }) => {
    if (!imageUrl) return null;
    return (
        <section id="dashboard-preview" className="py-16 md:py-24 px-4 md:px-6 bg-white">
            <div className="container mx-auto">
                <div className="text-center mb-10 md:mb-12">
                    <Reveal>
                        <h2 className="text-2xl md:text-4xl font-bold text-gray-900 mb-4 font-cairo-700">{title}</h2>
                        <p className="text-base md:text-lg text-gray-700 max-w-3xl mx-auto font-cairo-500 leading-relaxed">{subtitle}</p>
                    </Reveal>
                </div>
                <Reveal delay={200}>
                    <div className="perspective-container px-2 md:px-8">
                        <img src={imageUrl} alt="Dashboard Preview" className="rounded-xl shadow-2xl card-3d border border-gray-200 w-full h-auto max-w-5xl mx-auto"/>
                    </div>
                </Reveal>
            </div>
        </section>
    )
}

const Testimonials: React.FC<{title: string, items: Testimonial[], getLocalizedString: (ls: LocalizedString) => string}> = ({ title, items, getLocalizedString }) => {
    if (!items || items.length === 0) return null;
    return (
        <section id="testimonials" className="py-16 md:py-24 px-4 md:px-6 bg-gray-50">
            <div className="container mx-auto">
                <div className="text-center mb-10 md:mb-12">
                    <Reveal>
                        <h2 className="text-2xl md:text-4xl font-bold text-gray-900 font-cairo-700">{title}</h2>
                    </Reveal>
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 md:gap-8 max-w-5xl mx-auto">
                    {items.map((item, index) => (
                        <Reveal key={item.id} delay={index * 150}>
                            <div className="testimonial-card p-6 md:p-8 rounded-2xl shadow-sm border border-gray-200 h-full flex flex-col justify-between bg-white hover:border-indigo-100 transition-colors">
                                <QuoteIcon className="h-8 w-8 md:h-10 md:w-10 quote-icon mb-4 text-indigo-200" />
                                <p className="text-gray-700 text-base md:text-lg flex-grow font-cairo-500 leading-relaxed italic">"{getLocalizedString(item.quote)}"</p>
                                <div className="flex items-center mt-6 pt-6 border-t border-gray-100">
                                    <img src={item.avatarUrl} alt={getLocalizedString(item.name)} className="h-12 w-12 md:h-14 md:w-14 rounded-full object-cover border-2 border-white shadow-sm bg-gray-200"/>
                                    <div className="rtl:mr-4 ltr:ml-4">
                                        <p className="font-bold text-gray-900 font-cairo-600">{getLocalizedString(item.name)}</p>
                                        <p className="text-xs md:text-sm text-gray-500 font-cairo-500">{getLocalizedString(item.role)}</p>
                                    </div>
                                </div>
                            </div>
                        </Reveal>
                    ))}
                </div>
            </div>
        </section>
    )
}

const Pricing: React.FC<{ 
    title: string, 
    subtitle: string, 
    plans: PricingPlan[], 
    getLocalizedString: (ls: LocalizedString) => string,
    getLocalizedArray: (ls: LocalizedStringArray) => string[]
}> = ({ title, subtitle, plans, getLocalizedString, getLocalizedArray }) => {
    const { t } = useLanguage();
    
    const handleChoosePlan = (planName: string) => {
        const phoneNumber = '9647501787725';
        const message = `مرحباً، أود الاشتراك في خطة: ${planName}`;
        const encodedMessage = encodeURIComponent(message);
        window.open(`https://wa.me/${phoneNumber}?text=${encodedMessage}`, '_blank');
    };

    if (!plans || plans.length === 0) return null;

    return (
        <section id="pricing" className="py-16 md:py-24 px-4 md:px-6 bg-white">
            <div className="container mx-auto">
                <div className="text-center mb-12 md:mb-16">
                    <Reveal>
                        <h2 className="text-2xl md:text-4xl font-bold text-gray-900 mb-4 font-cairo-700">{title}</h2>
                        <p className="text-base md:text-lg text-gray-700 max-w-3xl mx-auto font-cairo-500 leading-relaxed">{subtitle}</p>
                    </Reveal>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8 max-w-6xl mx-auto items-stretch">
                    {plans.map((plan: PricingPlan, index) => {
                        const planName = getLocalizedString(plan.name);
                        return (
                             <Reveal key={plan.id} className="h-full" delay={index * 150}>
                                <div className={`perspective-container h-full`}>
                                    <div className={`card-3d bg-white rounded-2xl shadow-lg border p-6 md:p-8 flex flex-col h-full transition-transform hover:-translate-y-2 ${plan.isRecommended ? 'border-purple-500 ring-4 ring-purple-50 recommended-glow scale-105 md:scale-110 z-10' : 'border-gray-200'}`}>
                                        {plan.isRecommended && <span className="absolute top-0 right-0 bg-purple-600 text-white text-xs font-bold px-3 py-1 rounded-bl-lg rounded-tr-xl z-10 shadow-sm uppercase tracking-wider">{t('mostPopular')}</span>}
                                        <div className="flex-grow">
                                            <h3 className="text-xl md:text-2xl font-bold text-gray-900 font-cairo-700">{planName}</h3>
                                            <div className="my-4 md:my-6">
                                                <span className="text-4xl md:text-5xl font-extrabold text-gray-900 font-cairo-800">{getLocalizedString(plan.price)}</span>
                                                <span className="text-gray-500 font-cairo-500 text-sm">{getLocalizedString(plan.frequency)}</span>
                                            </div>
                                            <ul className="space-y-3 text-gray-600 font-cairo-500 text-sm md:text-base">
                                                {getLocalizedArray(plan.features).map((feature, i) => (
                                                    <li key={i} className="flex items-start gap-3">
                                                        <CheckCircleIcon className="h-5 w-5 md:h-6 md:w-6 text-green-500 flex-shrink-0 mt-0.5" />
                                                        <span>{feature}</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                        <button onClick={() => handleChoosePlan(planName)} className={`w-full mt-8 py-3 px-6 rounded-xl font-bold transition-all text-base md:text-lg shadow-md hover:shadow-lg active:scale-95 ${plan.isRecommended ? 'bg-indigo-600 text-white hover:bg-indigo-700' : 'bg-gray-900 text-white hover:bg-black'}`}>
                                            {t('choosePlan')}
                                        </button>
                                    </div>
                                </div>
                             </Reveal>
                        )
                    })}
                </div>
            </div>
        </section>
    );
};

const FAQ: React.FC<{ 
    title: string, 
    items: FAQItem[], 
    getLocalizedString: (ls: LocalizedString) => string 
}> = ({ title, items, getLocalizedString }) => {
    const [openId, setOpenId] = useState<string | null>(items && items.length > 0 ? items[0].id : null);

    if (!items || items.length === 0) return null;

    return (
        <section id="faq" className="py-16 md:py-24 px-4 md:px-6 bg-gray-50">
            <div className="container mx-auto max-w-3xl">
                <div className="text-center mb-10 md:mb-12">
                     <Reveal>
                        <h2 className="text-2xl md:text-4xl font-bold text-gray-900 font-cairo-700">{title}</h2>
                    </Reveal>
                </div>
                <div className="space-y-3 md:space-y-4">
                    {items.map(item => (
                         <Reveal key={item.id}>
                            <div className={`border rounded-lg bg-white transition-all ${openId === item.id ? 'border-indigo-200 ring-1 ring-indigo-50 shadow-sm' : 'border-gray-200 hover:border-gray-300'}`}>
                                <button
                                    onClick={() => setOpenId(openId === item.id ? null : item.id)}
                                    className="w-full flex justify-between items-center text-start p-4 md:p-5 font-semibold text-gray-800 font-cairo-600 text-sm md:text-base"
                                >
                                    <span>{getLocalizedString(item.question)}</span>
                                    <ChevronDownIcon className={`h-5 w-5 text-gray-400 transition-transform duration-300 ${openId === item.id ? 'transform rotate-180 text-indigo-600' : ''}`} />
                                </button>
                                <div className={`faq-item-content overflow-hidden transition-all duration-300 ease-in-out ${openId === item.id ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'}`}>
                                   <p className="px-4 md:px-5 pb-5 text-gray-600 font-cairo-500 leading-relaxed text-sm md:text-base border-t border-gray-50 pt-3">
                                     {getLocalizedString(item.answer)}
                                   </p>
                                </div>
                            </div>
                         </Reveal>
                    ))}
                </div>
            </div>
        </section>
    );
};

const Footer: React.FC<{
    settings: HomePageSettings,
    getLocalizedString: (ls: LocalizedString) => string
}> = ({ settings, getLocalizedString }) => {
    const { t } = useLanguage();

    const handleContactSupport = () => {
        const phoneNumber = '9647501787725';
        const message = `مرحباً فريق Smart AI Automation، لدي استفسار.`;
        const encodedMessage = encodeURIComponent(message);
        window.open(`https://wa.me/${phoneNumber}?text=${encodedMessage}`, '_blank');
    };

    return (
        <footer className="bg-gray-900 text-white" id="contact">
            {/* CTA Section */}
            <div className="container mx-auto px-4 md:px-6 py-12 md:py-16">
                <div className="bg-gradient-to-br from-indigo-600 to-purple-700 rounded-2xl p-8 md:p-12 text-center relative overflow-hidden shadow-2xl border border-white/10">
                    <div className="absolute -top-10 -left-10 w-32 h-32 bg-white/10 rounded-full opacity-50 blur-3xl"></div>
                    <div className="absolute -bottom-12 -right-12 w-48 h-48 bg-white/10 rounded-full opacity-50 blur-3xl"></div>
                    <Reveal>
                        <h2 className="text-2xl md:text-4xl font-bold mb-4 font-cairo-700 relative z-10">{getLocalizedString(settings.contactTitle)}</h2>
                        <p className="text-base md:text-lg text-indigo-100 mb-8 max-w-2xl mx-auto font-cairo-500 leading-relaxed relative z-10">{getLocalizedString(settings.contactSubtitle)}</p>
                        <button onClick={handleContactSupport} className="inline-flex items-center gap-3 bg-white text-indigo-600 px-6 md:px-8 py-3 md:py-4 rounded-lg font-bold text-base md:text-lg hover:bg-gray-50 transition-colors shadow-lg transform hover:scale-105 relative z-10">
                            <WhatsAppIcon className="h-6 w-6" />
                            {getLocalizedString(settings.contactButtonText)}
                        </button>
                    </Reveal>
                </div>
            </div>

            {/* Main Footer Content */}
            <div className="container mx-auto px-4 md:px-6 py-8 md:py-12">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-center md:text-start">
                    {/* Column 1: Brand */}
                    <div className="flex flex-col items-center md:items-start">
                        <div className="flex items-center gap-3 mb-4">
                            <SmartFunnelLogo className="h-8 w-8 md:h-10 md:w-10 grayscale brightness-200" />
                            <span className="text-lg md:text-xl font-bold tracking-tight">Smart AI Automation</span>
                        </div>
                        <p className="text-gray-400 max-w-sm font-cairo-500 leading-relaxed text-sm md:text-base">
                            {getLocalizedString(settings.aboutDescription)}
                        </p>
                    </div>

                    {/* Column 2: Legal */}
                    <div className="flex flex-col items-center md:items-start">
                        <h3 className="text-lg font-semibold mb-4 font-cairo-600">{t('footerLegal')}</h3>
                        <ul className="space-y-3">
                            <li>
                                <Link to="/privacy-policy" className="text-gray-400 hover:text-white transition-colors text-sm md:text-base">{t('privacyPolicyTitle')}</Link>
                            </li>
                            <li>
                                <a href="#" className="text-gray-400 hover:text-white transition-colors text-sm md:text-base">{t('footerFollowFacebook')}</a>
                            </li>
                            <li>
                                <a href="#" className="text-gray-400 hover:text-white transition-colors text-sm md:text-base">{t('footerFollowInstagram')}</a>
                            </li>
                        </ul>
                    </div>
                </div>
            </div>

            {/* Sub-Footer */}
            <div className="border-t border-gray-800">
                <div className="container mx-auto px-4 md:px-6 py-6 flex flex-col sm:flex-row justify-between items-center text-sm text-gray-500 gap-2">
                    <p className="text-center sm:text-start"> &copy; {new Date().getFullYear()} Smart AI Automation. {t('allRightsReserved')}</p>
                </div>
            </div>
        </footer>
    );
};


const HomePage: React.FC = () => {
    const { data: homePageSettings = {} as HomePageSettings, isLoading } = useHomePageSettings();
    const { data: homePageBotSettings = {} as HomePageBotSettings } = useHomePageBotSettings();
    const { language } = useLanguage();

    const getLocalizedString = useCallback((localizedString: LocalizedString | undefined): string => {
        if (!localizedString) return '';
        return localizedString[language] || localizedString['ar'] || localizedString['en'] || '';
    }, [language]);

    const getLocalizedArray = useCallback((localizedArray: LocalizedStringArray | undefined): string[] => {
        if (!localizedArray) return [];
        return localizedArray[language] || localizedArray['ar'] || localizedArray['en'] || [];
    }, [language]);

    if (isLoading) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <p className="animate-pulse">Loading...</p>
            </div>
        );
    }
    
    return (
        <div className="bg-white text-gray-800">
            <Header />
            <main>
                <Hero 
                    title={getLocalizedString(homePageSettings.heroTitle)}
                    subtitle={getLocalizedString(homePageSettings.heroSubtitle)}
                    buttonText={getLocalizedString(homePageSettings.heroButtonText)}
                    features={homePageSettings.features || []}
                    getLocalizedString={getLocalizedString}
                />
                <TrustedBy
                    title={getLocalizedString(homePageSettings.trustedByTitle)}
                    logos={homePageSettings.trustedByLogos || []}
                />
                <About 
                    title={getLocalizedString(homePageSettings.aboutTitle)}
                    description={getLocalizedString(homePageSettings.aboutDescription)}
                />
                <Features 
                    title={getLocalizedString(homePageSettings.featuresTitle)}
                    items={homePageSettings.features || []}
                    getLocalizedString={getLocalizedString}
                />
                <HowItWorks
                    title={getLocalizedString(homePageSettings.howItWorksTitle)}
                    subtitle={getLocalizedString(homePageSettings.howItWorksSubtitle)}
                    steps={homePageSettings.howItWorksSteps || []}
                    getLocalizedString={getLocalizedString}
                />
                 <DashboardPreview
                    title={getLocalizedString(homePageSettings.dashboardPreviewTitle)}
                    subtitle={getLocalizedString(homePageSettings.dashboardPreviewSubtitle)}
                    imageUrl={homePageSettings.dashboardPreviewImageId}
                />
                <Testimonials
                    title={getLocalizedString(homePageSettings.testimonialsTitle)}
                    items={homePageSettings.testimonials || []}
                    getLocalizedString={getLocalizedString}
                />
                <Pricing 
                    title={getLocalizedString(homePageSettings.pricingTitle)}
                    subtitle={getLocalizedString(homePageSettings.pricingSubtitle)}
                    plans={homePageSettings.pricingPlans || []}
                    getLocalizedString={getLocalizedString}
                    getLocalizedArray={getLocalizedArray}
                />
                <FAQ 
                    title={getLocalizedString(homePageSettings.faqTitle)}
                    items={homePageSettings.faqItems || []}
                    getLocalizedString={getLocalizedString}
                />
            </main>
            {homePageBotSettings.isEnabled && <HomePageChatbot settings={homePageBotSettings} />}
            <Footer settings={homePageSettings} getLocalizedString={getLocalizedString} />
        </div>
    );
};

export default HomePage;
