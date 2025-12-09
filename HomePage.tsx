import React, { useState, useCallback, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useDb } from './Auth';
import { useLanguage } from '../i18n/LanguageContext';
import { SmartFunnelLogo, WhatsAppIcon, CheckCircleIcon, ChevronDownIcon, QuoteIcon } from './Icons';
import LanguageSwitcher from './LanguageSwitcher';
import { LocalizedString, LocalizedStringArray, Language, PricingPlan, FAQItem, Feature, TrustedByLogo, HowItWorksStep, Testimonial, HomePageSettings } from '../types';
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
        <header className="sticky top-0 z-50 glass-header">
            <div className="container mx-auto px-6 py-4 flex justify-between items-center">
                <Link to="/" className="flex items-center gap-2">
                    <SmartFunnelLogo className="h-10 w-10"/>
                    <span className="text-xl font-bold text-gray-900">Smart AI Automation</span>
                </Link>
                <nav className="hidden lg:flex items-center gap-8">
                    {navLinks.map(link => (
                        <a key={link.href} href={link.href} onClick={handleNavClick} className="text-gray-600 hover:text-indigo-600 font-medium transition-colors">
                            {t(link.labelKey)}
                        </a>
                    ))}
                </nav>
                <div className="flex items-center gap-4">
                     <LanguageSwitcher />
                     <Link to="/login" className="bg-gray-800 text-white px-5 py-2 rounded-lg font-semibold hover:bg-gray-900 transition-colors hidden sm:inline-block btn-primary">
                        {t('login')}
                    </Link>
                    <button className="lg:hidden" onClick={() => setIsMenuOpen(!isMenuOpen)}>
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16m-7 6h7"></path></svg>
                    </button>
                </div>
            </div>
             {isMenuOpen && (
                <div className="lg:hidden bg-white py-4 px-6">
                    {navLinks.map(link => (
                        <a key={link.href} href={link.href} onClick={handleNavClick} className="block py-2 text-gray-700 hover:text-indigo-600">{t(link.labelKey)}</a>
                    ))}
                </div>
             )}
        </header>
    );
};

const Hero: React.FC<{ title: string, subtitle: string, buttonText: string, features: Feature[], getLocalizedString: (ls: LocalizedString) => string }> = ({ title, subtitle, buttonText, features, getLocalizedString }) => {
    return (
        <section id="home" className="relative hero-gradient-bg py-20 sm:py-28 px-6 overflow-hidden">
            <div className="container mx-auto grid lg:grid-cols-2 gap-12 items-center relative z-10">
                <div className="text-center lg:text-start animate-fade-in-up">
                    <h1 className="text-4xl md:text-5xl font-extrabold text-gray-900 leading-tight tracking-tight font-cairo-800">
                        {title}
                    </h1>
                    <p className="mt-6 text-lg md:text-xl text-gray-700 max-w-xl mx-auto lg:mx-0 font-cairo-500 leading-relaxed" style={{ animationDelay: '0.2s' }}>
                        {subtitle}
                    </p>
                    <a href="#pricing" className="mt-10 inline-block bg-indigo-600 text-white px-10 py-4 rounded-lg font-bold text-lg btn-primary" style={{ animationDelay: '0.4s' }}>
                        {buttonText}
                    </a>
                </div>
                <div className="hidden lg:flex items-center justify-center animate-fade-in-up" style={{ animationDelay: '0.3s' }}>
                     <div className="relative w-[350px] h-[400px]">
                        {features.slice(0, 3).map((feature, index) => (
                             <Reveal key={feature.id} delay={index * 200}>
                                <div className={`absolute bg-white p-4 rounded-2xl shadow-lg border border-gray-100 w-64 ${index === 0 ? 'top-0 left-0' : index === 1 ? 'top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-10 scale-110 shadow-2xl' : 'bottom-0 right-0'}`}>
                                    <div className="flex items-center gap-3">
                                        <div className="bg-indigo-100 p-2 rounded-full">
                                            <DynamicIcon name={feature.icon} className="h-6 w-6 text-indigo-500" />
                                        </div>
                                        <h3 className="text-md font-bold text-gray-900">{getLocalizedString(feature.title)}</h3>
                                    </div>
                                    <p className="text-xs text-gray-600 leading-tight mt-2">{getLocalizedString(feature.description)}</p>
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
        <div className="bg-white py-12">
            <div className="container mx-auto px-6">
                <p className="text-center font-semibold text-gray-500 mb-6">{title}</p>
                <div className="flex justify-center items-center gap-8 md:gap-12 flex-wrap trusted-by-logos">
                    {logos.map(logo => (
                        <img key={logo.id} src={logo.logoUrl} alt={logo.name} className="h-8 md:h-10" />
                    ))}
                </div>
            </div>
        </div>
    )
}

const About: React.FC<{ title: string, description: string }> = ({ title, description }) => (
    <section id="about" className="py-20 px-6 bg-gray-50">
        <div className="container mx-auto text-center max-w-4xl">
            <Reveal>
                <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4 font-cairo-700">{title}</h2>
                <p className="text-lg text-gray-700 font-cairo-500 leading-relaxed">
                    {description}
                </p>
            </Reveal>
        </div>
    </section>
);

const Features: React.FC<{ title: string, items: Feature[], getLocalizedString: (ls: LocalizedString) => string }> = ({ title, items, getLocalizedString }) => {
    if (!items || items.length === 0) return null;
    return (
        <section id="features" className="py-20 px-6 bg-white">
            <div className="container mx-auto">
                <div className="text-center mb-16">
                     <Reveal>
                        <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4 font-cairo-700">{title}</h2>
                     </Reveal>
                </div>
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {items.map((service, index) => (
                         <Reveal key={service.id} delay={index * 100} className="glowing-card-container">
                             <div className="bg-white p-6 rounded-2xl text-center shadow-lg border border-gray-100 h-full glowing-card">
                                <div className="inline-flex items-center justify-center h-16 w-16 rounded-full bg-indigo-100 mb-5">
                                    <DynamicIcon name={service.icon} className="h-8 w-8 text-indigo-500" />
                                </div>
                                <h3 className="text-xl font-bold text-gray-900 mb-3 font-cairo-700">{getLocalizedString(service.title)}</h3>
                                <p className="text-gray-700 font-cairo-500 leading-relaxed text-sm">{getLocalizedString(service.description)}</p>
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
        <section id="how-it-works" className="py-20 px-6 bg-gray-50">
            <div className="container mx-auto">
                <div className="text-center mb-16">
                    <Reveal>
                        <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4 font-cairo-700">{title}</h2>
                        <p className="text-lg text-gray-700 max-w-3xl mx-auto font-cairo-500 leading-relaxed">{subtitle}</p>
                    </Reveal>
                </div>
                <div className="max-w-3xl mx-auto">
                    {steps.map((step, index) => (
                        <Reveal key={step.id} className="relative rtl:pr-12 ltr:pl-12 pb-12 timeline-item">
                            <div className="absolute top-0 rtl:right-0 ltr:left-0">
                                <div className="flex items-center justify-center w-12 h-12 rounded-full bg-indigo-600 text-white font-bold text-xl">
                                    {index + 1}
                                </div>
                            </div>
                            <div className="bg-white p-6 rounded-lg shadow-md border">
                                <div className="flex items-center gap-3 mb-3">
                                    <DynamicIcon name={step.icon} className="h-6 w-6 text-indigo-600" />
                                    <h3 className="text-xl font-bold text-gray-900 font-cairo-700">{getLocalizedString(step.title)}</h3>
                                </div>
                                <p className="text-gray-700 font-cairo-500 leading-relaxed">{getLocalizedString(step.description)}</p>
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
        <section id="dashboard-preview" className="py-20 px-6 bg-white">
            <div className="container mx-auto">
                <div className="text-center mb-12">
                    <Reveal>
                        <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4 font-cairo-700">{title}</h2>
                        <p className="text-lg text-gray-700 max-w-3xl mx-auto font-cairo-500 leading-relaxed">{subtitle}</p>
                    </Reveal>
                </div>
                <Reveal delay={200}>
                    <div className="perspective-container">
                        <img src={imageUrl} alt="Dashboard Preview" className="rounded-xl shadow-2xl card-3d border border-gray-200"/>
                    </div>
                </Reveal>
            </div>
        </section>
    )
}

const Testimonials: React.FC<{title: string, items: Testimonial[], getLocalizedString: (ls: LocalizedString) => string}> = ({ title, items, getLocalizedString }) => {
    if (!items || items.length === 0) return null;
    return (
        <section id="testimonials" className="py-20 px-6 bg-gray-50">
            <div className="container mx-auto">
                <div className="text-center mb-12">
                    <Reveal>
                        <h2 className="text-3xl md:text-4xl font-bold text-gray-900 font-cairo-700">{title}</h2>
                    </Reveal>
                </div>
                <div className="grid lg:grid-cols-2 gap-8 max-w-5xl mx-auto">
                    {items.map((item, index) => (
                        <Reveal key={item.id} delay={index * 150}>
                            <div className="testimonial-card p-8 rounded-lg shadow-sm border border-gray-200 h-full flex flex-col justify-between">
                                <QuoteIcon className="h-12 w-12 quote-icon mb-4" />
                                <p className="text-gray-700 text-lg flex-grow font-cairo-500 leading-relaxed">"{getLocalizedString(item.quote)}"</p>
                                <div className="flex items-center mt-6 pt-6 border-t">
                                    <img src={item.avatarUrl} alt={getLocalizedString(item.name)} className="h-14 w-14 rounded-full object-cover"/>
                                    <div className="rtl:mr-4 ltr:ml-4">
                                        <p className="font-bold text-gray-900 font-cairo-600">{getLocalizedString(item.name)}</p>
                                        <p className="text-sm text-gray-500 font-cairo-500">{getLocalizedString(item.role)}</p>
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
        <section id="pricing" className="py-24 px-6 bg-white">
            <div className="container mx-auto">
                <div className="text-center mb-16">
                    <Reveal>
                        <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4 font-cairo-700">{title}</h2>
                        <p className="text-lg text-gray-700 max-w-3xl mx-auto font-cairo-500 leading-relaxed">{subtitle}</p>
                    </Reveal>
                </div>
                <div className="grid lg:grid-cols-3 gap-8 max-w-5xl mx-auto items-stretch">
                    {plans.map((plan: PricingPlan, index) => {
                        const planName = getLocalizedString(plan.name);
                        return (
                             <Reveal key={plan.id} className="h-full" delay={index * 150}>
                                <div className={`perspective-container h-full`}>
                                    <div className={`card-3d bg-white rounded-2xl shadow-xl border p-8 flex flex-col h-full ${plan.isRecommended ? 'border-purple-500 recommended-glow' : 'border-gray-200'}`}>
                                        {plan.isRecommended && <span className="absolute top-0 right-0 bg-purple-500 text-white text-xs font-bold px-3 py-1 rounded-bl-lg rounded-tr-xl z-10">{t('mostPopular')}</span>}
                                        <div className="flex-grow">
                                            <h3 className="text-2xl font-bold text-gray-900 font-cairo-700">{planName}</h3>
                                            <div className="my-6">
                                                <span className="text-5xl font-extrabold text-gray-900 font-cairo-800">{getLocalizedString(plan.price)}</span>
                                                <span className="text-gray-500 font-cairo-500">{getLocalizedString(plan.frequency)}</span>
                                            </div>
                                            <ul className="space-y-4 text-gray-700 font-cairo-500">
                                                {getLocalizedArray(plan.features).map((feature, i) => (
                                                    <li key={i} className="flex items-center gap-3">
                                                        <CheckCircleIcon className="h-6 w-6 text-green-500 flex-shrink-0" />
                                                        <span>{feature}</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                        <button onClick={() => handleChoosePlan(planName)} className={`w-full mt-10 py-3 px-6 rounded-lg font-semibold transition-colors text-lg ${plan.isRecommended ? 'bg-indigo-600 text-white hover:bg-indigo-700' : 'bg-gray-800 text-white hover:bg-gray-900'}`}>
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
        <section id="faq" className="py-20 px-6 bg-gray-50">
            <div className="container mx-auto max-w-3xl">
                <div className="text-center mb-12">
                     <Reveal>
                        <h2 className="text-3xl md:text-4xl font-bold text-gray-900 font-cairo-700">{title}</h2>
                    </Reveal>
                </div>
                <div className="space-y-4">
                    {items.map(item => (
                         <Reveal key={item.id}>
                            <div className="border border-gray-200 rounded-lg bg-white">
                                <button
                                    onClick={() => setOpenId(openId === item.id ? null : item.id)}
                                    className="w-full flex justify-between items-center text-start p-5 font-semibold text-gray-800 font-cairo-600"
                                >
                                    <span>{getLocalizedString(item.question)}</span>
                                    <ChevronDownIcon className={`h-5 w-5 transition-transform ${openId === item.id ? 'transform rotate-180' : ''}`} />
                                </button>
                                <div className={`faq-item-content ${openId === item.id ? 'open' : ''}`}>
                                   <p className="px-5 pb-5 text-gray-700 font-cairo-500 leading-relaxed">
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
            <div className="container mx-auto px-6 py-16">
                <div className="bg-gradient-to-br from-indigo-600 to-purple-700 rounded-2xl p-8 md:p-12 text-center relative overflow-hidden">
                    <div className="absolute -top-10 -left-10 w-32 h-32 bg-white/10 rounded-full opacity-50"></div>
                    <div className="absolute -bottom-12 -right-12 w-48 h-48 bg-white/10 rounded-full opacity-50"></div>
                    <Reveal>
                        <h2 className="text-3xl md:text-4xl font-bold mb-4 font-cairo-700 relative z-10">{getLocalizedString(settings.contactTitle)}</h2>
                        <p className="text-lg text-indigo-100 mb-8 max-w-2xl mx-auto font-cairo-500 leading-relaxed relative z-10">{getLocalizedString(settings.contactSubtitle)}</p>
                        <button onClick={handleContactSupport} className="inline-flex items-center gap-3 bg-white text-indigo-600 px-8 py-3 rounded-lg font-bold text-lg hover:bg-gray-200 transition-colors shadow-lg transform hover:scale-105 relative z-10">
                            <WhatsAppIcon className="h-6 w-6" />
                            {getLocalizedString(settings.contactButtonText)}
                        </button>
                    </Reveal>
                </div>
            </div>

            {/* Main Footer Content */}
            <div className="container mx-auto px-6 py-12">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    {/* Column 1: Brand */}
                    <div>
                        <div className="flex items-center gap-3 mb-4">
                            <SmartFunnelLogo className="h-10 w-10" />
                            <span className="text-xl font-bold">Smart AI Automation</span>
                        </div>
                        <p className="text-gray-400 max-w-sm font-cairo-500 leading-relaxed">
                            {getLocalizedString(settings.aboutDescription)}
                        </p>
                    </div>

                    {/* Column 2: Legal */}
                    <div>
                        <h3 className="text-lg font-semibold mb-4 font-cairo-600">{t('footerLegal')}</h3>
                        <ul className="space-y-3">
                            <li>
                                <Link to="/privacy-policy" className="text-gray-400 hover:text-white transition-colors">{t('privacyPolicyTitle')}</Link>
                            </li>
                        </ul>
                    </div>
                </div>
            </div>

            {/* Sub-Footer */}
            <div className="border-t border-gray-800">
                <div className="container mx-auto px-6 py-6 flex flex-col sm:flex-row justify-between items-center text-sm text-gray-500">
                    <p> &copy; {new Date().getFullYear()} Smart AI Automation. {t('allRightsReserved')}</p>
                </div>
            </div>
        </footer>
    );
};


const HomePage: React.FC = () => {
    const { homePageSettings, homePageBotSettings, loading } = useDb();
    const { language } = useLanguage();

    const getLocalizedString = useCallback((localizedString: LocalizedString | undefined): string => {
        if (!localizedString) return '';
        return localizedString[language] || localizedString['ar'] || localizedString['en'] || '';
    }, [language]);

    const getLocalizedArray = useCallback((localizedArray: LocalizedStringArray | undefined): string[] => {
        if (!localizedArray) return [];
        return localizedArray[language] || localizedArray['ar'] || localizedArray['en'] || [];
    }, [language]);

    if (loading) {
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