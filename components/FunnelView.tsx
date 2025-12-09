
import React, { useState, useEffect, useRef, Suspense, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useDb, toCamel } from './Auth';
import { Funnel, Lead, PageCustomizationSettings, User, FunnelStep, InteractionEvent } from '../types';
import { CheckCircleIcon, PlayIcon, PauseIcon, ThreeDHeartIcon, ThreeDFireIcon, ThreeDLikeIcon } from './Icons';
import { useLanguage } from '../i18n/LanguageContext';
import { useNotification } from '../contexts/NotificationContext';
import { supabase } from '../services/supabaseClient';

// Static Imports for Core Components (Optimization: Removes secondary loading spinner)
import { IntroPage } from './IntroPage';
import DynamicLeadCapturePage from './DynamicLeadCapturePage';

// Lazy Loaded Components (Secondary/Conditional)
const Chatbot = React.lazy(() => import('./Chatbot'));
const Quiz = React.lazy(() => import('./Quiz'));
const CommentsSection = React.lazy(() => import('./CommentsSection'));

// --- Types ---
interface Reaction {
    id: number;
    type: 'heart' | 'fire' | 'like';
    x: number; // Random horizontal position
    delay: number;
}

// --- Local Helpers ---
const ensureAbsoluteUrl = (url: string | undefined): string | undefined => {
    if (!url) return undefined;
    const trimmedUrl = url.trim();
    if (!trimmedUrl) return undefined;
    if (trimmedUrl.startsWith('http://') || trimmedUrl.startsWith('https://')) return trimmedUrl;
    return `https://${trimmedUrl}`;
};

const LoadingFallback = () => (
    <div className="flex h-full w-full items-center justify-center p-10 min-h-[50vh]">
        <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
    </div>
);

// --- Visual Components ---

const FunnelProgress: React.FC<{ steps: FunnelStep[], currentStepIndex: number, isCompleted: boolean }> = React.memo(({ steps, currentStepIndex, isCompleted }) => {
    return (
        <div className="flex items-center justify-center w-full px-4 py-3 overflow-x-hidden bg-white/80 backdrop-blur-md sticky top-0 z-40 border-b border-gray-100 md:rounded-b-2xl md:bg-transparent md:backdrop-blur-none md:static md:border-none">
            <div className="flex items-center gap-1">
                {steps.map((step, index) => {
                    let status = 'upcoming';
                    if (isCompleted || index < currentStepIndex) status = 'completed';
                    else if (index === currentStepIndex) status = 'current';

                    return (
                        <div key={index} className="flex items-center">
                            {/* Connector Line */}
                            {index > 0 && (
                                <div className={`w-3 md:w-8 h-0.5 mx-0.5 rounded-full transition-all duration-700 ${index <= currentStepIndex || isCompleted ? 'bg-indigo-500' : 'bg-slate-200'}`}></div>
                            )}
                            
                            {/* Step Circle */}
                            <div 
                                className={`
                                    flex items-center justify-center w-6 h-6 md:w-10 md:h-10 rounded-full border-2 transition-all duration-500 
                                    ${status === 'completed' ? 'bg-indigo-600 border-indigo-600 text-white' : ''}
                                    ${status === 'current' ? 'bg-white border-indigo-600 text-indigo-600 shadow-md ring-2 ring-indigo-100' : ''}
                                    ${status === 'upcoming' ? 'bg-white border-slate-200 text-slate-300' : ''}
                                `}
                            >
                                {status === 'completed' ? (
                                    <CheckCircleIcon className="w-3 h-3 md:w-5 md:h-5" />
                                ) : (
                                    <span className="font-bold text-[10px] md:text-sm">{index + 1}</span>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
});

// --- Custom Video Player Component ---
const CustomVideoPlayer: React.FC<{ 
    src: string; 
    onEnded: () => void;
    onMilestone: (percentage: number) => void;
}> = React.memo(({ src, onEnded, onMilestone }) => {
    const videoRef = useRef<HTMLVideoElement>(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [progress, setProgress] = useState(0);
    const [playbackRate, setPlaybackRate] = useState(1);
    const [reactions, setReactions] = useState<Reaction[]>([]);
    const [viewerCount, setViewerCount] = useState(Math.floor(Math.random() * 200) + 250); 
    const [showControls, setShowControls] = useState(true);
    const controlTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    
    // Milestones tracking
    const reachedMilestones = useRef<Set<number>>(new Set());

    // Handle Controls Visibility
    const handleUserActivity = () => {
        setShowControls(true);
        if (controlTimeoutRef.current) clearTimeout(controlTimeoutRef.current);
        if (isPlaying) {
            controlTimeoutRef.current = setTimeout(() => setShowControls(false), 2500);
        }
    };

    useEffect(() => {
        if (!isPlaying) setShowControls(true);
    }, [isPlaying]);

    // Toggle Play/Pause
    const togglePlay = () => {
        if (videoRef.current) {
            if (isPlaying) {
                videoRef.current.pause();
                setShowControls(true);
            } else {
                videoRef.current.play();
                handleUserActivity();
            }
            setIsPlaying(!isPlaying);
        }
    };

    // Update Progress and Check Milestones
    const handleTimeUpdate = () => {
        if (videoRef.current) {
            const current = videoRef.current.currentTime;
            const duration = videoRef.current.duration;
            if (duration > 0) {
                const ratio = current / duration;
                setProgress(ratio * 100);

                const milestones = [0.25, 0.50, 0.75, 0.95];
                milestones.forEach(m => {
                    if (ratio >= m && !reachedMilestones.current.has(m)) {
                        onMilestone(m * 100);
                        reachedMilestones.current.add(m);
                    }
                });
            }
        }
    };

    // Reset milestones on src change
    useEffect(() => {
        reachedMilestones.current.clear();
        setProgress(0);
        setIsPlaying(false);
    }, [src]);

    // Change Speed
    const changeSpeed = (rate: number) => {
        setPlaybackRate(rate);
        if (videoRef.current) {
            videoRef.current.playbackRate = rate;
        }
    };

    // --- Live Reactions Logic ---
    const addReaction = useCallback((type: 'heart' | 'fire' | 'like', isAuto = false) => {
        const id = Date.now() + Math.random();
        // Random horizontal position, biased towards right side where buttons are
        const randomX = isAuto ? 75 + Math.random() * 15 : 82 + Math.random() * 5; 
        
        setReactions(prev => {
            const newReactions = [...prev, { id, type, x: randomX, delay: 0 }];
            if (newReactions.length > 25) return newReactions.slice(newReactions.length - 25);
            return newReactions;
        });

        setTimeout(() => {
            setReactions(prev => prev.filter(r => r.id !== id));
        }, 2500);
    }, []);

    useEffect(() => {
        if (!isPlaying) return;
        const interval = setInterval(() => {
            const types: ('heart' | 'fire' | 'like')[] = ['heart', 'fire', 'like', 'heart', 'like', 'heart']; 
            const randomType = types[Math.floor(Math.random() * types.length)];
            if (Math.random() > 0.6) { 
                addReaction(randomType, true);
            }
        }, 2000); 

        const viewerInterval = setInterval(() => {
            setViewerCount(prev => {
                const change = Math.floor(Math.random() * 5) - 2; 
                return Math.max(120, prev + change); 
            });
        }, 5000); 

        return () => { clearInterval(interval); clearInterval(viewerInterval); };
    }, [isPlaying, addReaction]);

    return (
        <div 
            className="relative w-full bg-black group overflow-hidden md:rounded-3xl shadow-xl aspect-video md:aspect-[16/9] border-b border-gray-800 md:border-none"
            onMouseMove={handleUserActivity}
            onClick={handleUserActivity}
            onTouchStart={handleUserActivity}
        >
            
            {/* Live Viewer Badge - Elegant Glass */}
            <div className="absolute top-4 left-4 z-20 flex items-center gap-2">
                <div className="bg-black/40 backdrop-blur-md text-white px-3 py-1 rounded-full flex items-center gap-1.5 text-[10px] font-bold border border-white/10 shadow-lg pointer-events-none">
                    <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-red-600"></span>
                    </span>
                    <span className="opacity-90 tracking-wider">LIVE</span>
                    <span className="w-[1px] h-3 bg-white/20 mx-1"></span>
                    <span className="font-mono tabular-nums">{viewerCount}</span>
                </div>
            </div>

            {/* Video Element - OPTIMIZED: preload="metadata" instead of auto */}
            <video 
                ref={videoRef}
                src={src}
                className="w-full h-full object-contain"
                onEnded={() => { setIsPlaying(false); setShowControls(true); onEnded(); }}
                onTimeUpdate={handleTimeUpdate}
                playsInline
                preload="metadata"
                onClick={togglePlay}
                onPlay={() => { onMilestone(0.1); }} // Start
            />

            {/* Floating Reactions Container (Overlay) */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden z-10">
                {reactions.map(r => (
                    <div 
                        key={r.id}
                        className="absolute bottom-20 animate-float-up opacity-0 transform transition-transform"
                        style={{ 
                            left: `${r.x}%`, 
                            animationDuration: '2.5s' 
                        }}
                    >
                        {r.type === 'heart' && <ThreeDHeartIcon className="w-6 h-6 md:w-8 md:h-8 drop-shadow-md" />}
                        {r.type === 'fire' && <ThreeDFireIcon className="w-6 h-6 md:w-8 md:h-8 drop-shadow-md" />}
                        {r.type === 'like' && <ThreeDLikeIcon className="w-6 h-6 md:w-8 md:h-8 drop-shadow-md" />}
                    </div>
                ))}
            </div>

            {/* Vertical Action Bar (Right Side) - Compact for Mobile */}
            <div className={`absolute right-2 md:right-4 bottom-16 md:bottom-24 flex flex-col gap-3 z-30 transition-opacity duration-300 ${showControls ? 'opacity-100' : 'opacity-0 md:opacity-100'}`}>
                <button onClick={(e) => { e.stopPropagation(); addReaction('like'); }} className="group flex flex-col items-center">
                    <div className="bg-black/30 backdrop-blur-md p-2 md:p-3 rounded-full border border-white/10 hover:bg-blue-500/40 transition-all transform active:scale-90 shadow-lg">
                        <ThreeDLikeIcon className="w-5 h-5 md:w-6 md:h-6 text-blue-400" />
                    </div>
                </button>
                <button onClick={(e) => { e.stopPropagation(); addReaction('fire'); }} className="group flex flex-col items-center">
                    <div className="bg-black/30 backdrop-blur-md p-2 md:p-3 rounded-full border border-white/10 hover:bg-orange-500/40 transition-all transform active:scale-90 shadow-lg">
                        <ThreeDFireIcon className="w-5 h-5 md:w-6 md:h-6 text-orange-400" />
                    </div>
                </button>
                <button onClick={(e) => { e.stopPropagation(); addReaction('heart'); }} className="group flex flex-col items-center">
                    <div className="bg-black/30 backdrop-blur-md p-2 md:p-3 rounded-full border border-white/10 hover:bg-red-500/40 transition-all transform active:scale-90 shadow-lg">
                        <ThreeDHeartIcon className="w-5 h-5 md:w-6 md:h-6 text-red-400" />
                    </div>
                </button>
            </div>

            {/* Bottom Controls Overlay - Refined Gradient */}
            <div className={`absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent pt-12 pb-3 px-4 transition-opacity duration-300 z-20 ${showControls ? 'opacity-100' : 'opacity-0'}`}>
                
                {/* Slim Progress Bar */}
                <div 
                    className="w-full h-1 bg-white/30 rounded-full mb-3 cursor-pointer group/progress relative overflow-hidden"
                    onClick={(e) => {
                        e.stopPropagation();
                        if(videoRef.current) {
                            const rect = e.currentTarget.getBoundingClientRect();
                            const pos = (e.clientX - rect.left) / rect.width;
                            videoRef.current.currentTime = pos * videoRef.current.duration;
                        }
                    }}
                >
                    <div 
                        className="h-full bg-indigo-500 rounded-full relative"
                        style={{ width: `${progress}%` }}
                    >
                        <div className="absolute right-0 top-1/2 -translate-y-1/2 w-3 h-3 bg-white rounded-full shadow-lg scale-0 group-hover/progress:scale-100 transition-transform"></div>
                    </div>
                </div>

                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <button 
                            onClick={(e) => { e.stopPropagation(); togglePlay(); }}
                            className="text-white hover:text-indigo-400 transition"
                        >
                            {isPlaying ? <PauseIcon className="w-6 h-6 md:w-8 md:h-8" /> : <PlayIcon className="w-6 h-6 md:w-8 md:h-8" />}
                        </button>
                        
                        <span className="text-[10px] md:text-xs text-gray-300 font-mono tracking-wider opacity-80">
                            {videoRef.current ? 
                                `${Math.floor(videoRef.current.currentTime / 60)}:${Math.floor(videoRef.current.currentTime % 60).toString().padStart(2, '0')} / ${Math.floor(videoRef.current.duration / 60) || 0}:${Math.floor(videoRef.current.duration % 60 || 0).toString().padStart(2, '0')}` 
                                : "0:00 / 0:00"
                            }
                        </span>
                    </div>

                    <div className="flex bg-black/30 backdrop-blur-md rounded-lg p-0.5 gap-0.5 border border-white/5">
                        {[1, 1.5, 2].map(rate => (
                            <button
                                key={rate}
                                onClick={(e) => { e.stopPropagation(); changeSpeed(rate); }}
                                className={`px-2 py-0.5 text-[10px] font-bold rounded transition ${playbackRate === rate ? 'bg-white/20 text-white' : 'text-gray-400 hover:text-white'}`}
                            >
                                {rate}x
                            </button>
                        ))}
                    </div>
                </div>
            </div>
            
            {/* Center Play Button Overlay */}
            {!isPlaying && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/20 backdrop-blur-[1px] z-10 pointer-events-none">
                    <div className="bg-white/10 backdrop-blur-md p-4 md:p-6 rounded-full border border-white/20 shadow-2xl animate-pulse">
                        <PlayIcon className="w-10 h-10 md:w-16 md:h-16 text-white ml-1" />
                    </div>
                </div>
            )}
        </div>
    );
});

// --- Main Component ---

const FunnelView: React.FC = () => {
    const { username, funnelSlug } = useParams<{ username?: string, funnelSlug?: string }>();
    const { saveDoc } = useDb();
    const { t } = useLanguage();
    const { showNotification } = useNotification();
    
    // React Query for Data Fetching
    const { data: funnelData, isLoading, error } = useQuery({
        queryKey: ['public-funnel', username, funnelSlug],
        queryFn: async () => {
            if (!username || !funnelSlug) throw new Error("Missing URL parameters");

            let decodedUsername = '';
            try { 
                decodedUsername = decodeURIComponent(username.replace(/\+/g, ' ')).trim(); 
            } catch { 
                decodedUsername = username; 
            }

            // Parallel Fetch
            const [profileRes, funnelRes] = await Promise.all([
                supabase.from('profiles').select('id, username, role').ilike('username', decodedUsername).maybeSingle(),
                supabase.from('funnels').select('*').eq('slug', funnelSlug)
            ]);

            const userProfile = profileRes.data;
            if (!userProfile) throw new Error("User not found");

            // Find specific funnel belonging to this owner
            const targetFunnel = funnelRes.data?.find((f: any) => f.owner_id === userProfile.id);

            if (!targetFunnel) throw new Error("Funnel not found");

            // Fetch Settings
            const { data: settingsData } = await supabase
                .from('page_customization_settings')
                .select('*')
                .eq('owner_id', userProfile.id)
                .maybeSingle();

            return {
                funnel: toCamel(targetFunnel) as Funnel,
                owner: toCamel(userProfile) as User,
                settings: settingsData ? toCamel(settingsData) as PageCustomizationSettings : null
            };
        },
        staleTime: 1000 * 60 * 5, // Cache for 5 minutes
        retry: 1,
        refetchOnWindowFocus: false,
        refetchOnMount: false, // Don't refetch on component mount if cache is valid
    });

    // Destructure data
    const funnel = funnelData?.funnel || null;
    const owner = funnelData?.owner || null;
    const localSettings = funnelData?.settings || null;

    // View State
    const [currentLead, setCurrentLead] = useState<Lead | null>(null);
    const [currentStepIndex, setCurrentStepIndex] = useState(0);
    const [view, setView] = useState<'intro' | 'capture' | 'video' | 'quiz' | 'completed'>('capture');
    const [isVideoCompleted, setIsVideoCompleted] = useState(false);
    
    // Add preLeadInteractions ref here
    const preLeadInteractions = useRef<InteractionEvent[]>([]);

    // Visit Counter (Effect)
    const visitIncremented = useRef(false);
    useEffect(() => {
        if (funnel) {
            if (funnel.showIntroPage && view === 'capture' && !visitIncremented.current) {
                setView('intro');
            }

            if (!visitIncremented.current) {
                visitIncremented.current = true;
                const currentVisits = funnel.visits || 0;
                supabase.from('funnels')
                    .update({ visits: currentVisits + 1 })
                    .eq('id', funnel.id)
                    .then(({ error }) => { if (error) console.warn("Failed to increment visits", error); });
            }
        }
    }, [funnel, view]);

    // Tracking Helper
    const trackEvent = useCallback(async (type: InteractionEvent['type'], details: string) => {
        const event: InteractionEvent = {
            type,
            details,
            timestamp: new Date().toISOString(),
            stepId: funnel?.steps[currentStepIndex]?.id
        };

        if (currentLead) {
            // Update existing lead in DB
            try {
                // Fetch current log to append
                const currentLog = currentLead.progress.interactionLog || [];
                const updatedLog = [...currentLog, event];
                
                // Optimistic UI update
                const updatedLead = { ...currentLead, progress: { ...currentLead.progress, interactionLog: updatedLog } };
                setCurrentLead(updatedLead);

                await saveDoc('leads', updatedLead);
            } catch (e) {
                console.error("Failed to save interaction", e);
            }
        } else {
            // Buffer event if lead not yet created (e.g. form interactions)
            preLeadInteractions.current.push(event);
        }
    }, [currentLead, funnel, currentStepIndex, saveDoc]);

    const handleLeadSubmit = useCallback(async (leadData: any) => {
        if (!funnel) return;
        try {
            const { data: existing } = await supabase.from('leads').select('id').eq('funnel_id', funnel.id).eq('phone', leadData.phone).maybeSingle();
            if (existing) { 
                showNotification("رقم الهاتف مسجل مسبقاً في هذا المسار", 'error'); 
                throw new Error("رقم الهاتف مسجل مسبقاً");
            }

            // Include pre-buffered events
            const initialLog = [...preLeadInteractions.current];
            initialLog.push({ type: 'step_view', details: 'Lead captured, starting Step 1', timestamp: new Date().toISOString(), stepId: funnel.steps[0]?.id });

            const newLead = {
                funnelId: funnel.id,
                ownerId: funnel.ownerId, 
                ...leadData,
                progress: { 
                    currentStep: 0, 
                    completed: false,
                    interactionLog: initialLog 
                },
                createdAt: new Date().toISOString(),
                lastActive: new Date().toISOString()
            };
            const saved = await saveDoc('leads', newLead);
            setCurrentLead(saved);
            
            setView('video');
        } catch (e: any) {
            console.error("Failed to save lead:", e);
            throw e; 
        }
    }, [funnel, saveDoc, showNotification]);

    const handleVideoEnd = useCallback(() => {
        setIsVideoCompleted(true);
        trackEvent('video_milestone', 'Video Completed (100%)');
    }, [trackEvent]);

    const handleVideoMilestone = useCallback((percentage: number) => {
        const p = percentage === 0.1 ? 'Started' : `${Math.round(percentage)}%`;
        trackEvent('video_milestone', `Video Progress: ${p}`);
    }, [trackEvent]);

    const proceedToQuiz = () => {
        trackEvent('step_view', 'Proceeding to Quiz/Next Step');
        const step = funnel?.steps[currentStepIndex];
        if (step?.questions?.length > 0) {
            setView('quiz');
        } else {
            handleStepComplete({});
        }
    };

    const handleStepComplete = async (answers: any) => {
        if (!currentLead || !funnel) return;
        const nextIdx = currentStepIndex + 1;
        const isComplete = nextIdx >= funnel.steps.length;
        
        const updatedLead = {
            ...currentLead,
            lastActive: new Date().toISOString(),
            progress: {
                ...currentLead.progress,
                currentStep: nextIdx,
                completed: isComplete,
                quizAnswers: { ...currentLead.progress.quizAnswers, [funnel.steps[currentStepIndex].id]: answers }
            }
        };
        
        await saveDoc('leads', updatedLead);
        setCurrentLead(updatedLead);
        
        if (isComplete) {
            trackEvent('step_view', 'Funnel Completed');
            setView('completed');
        } else {
            setCurrentStepIndex(nextIdx);
            setIsVideoCompleted(false); 
            trackEvent('step_view', `Starting Step ${nextIdx + 1}`);
            setView('video');
        }
    };

    const handleCtaClick = (btnLabel: string) => {
        trackEvent('cta_click', `Clicked CTA: ${btnLabel}`);
    };

    if (isLoading) return <LoadingFallback />;
    
    if (error || !funnel) return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100 p-4 text-center" dir="ltr">
            <h1 className="text-4xl font-bold text-gray-800 mb-4">Funnel Not Found</h1>
            <p className="text-gray-600 mb-6">{error instanceof Error ? error.message : "The funnel you are looking for does not exist or has been removed."}</p>
        </div>
    );

    const displaySettings = {
        ownerId: funnel.ownerId,
        title: t('welcomeToFunnel', {funnelName: funnel.name}),
        description: t('leadFormDescription'),
        pageBackground: { type: 'solid' as const, color1: '#f3f4f6' },
        cardBackground: { type: 'solid' as const, color1: '#ffffff' },
        buttonBackground: { type: 'solid' as const, color1: '#6366f1' },
        textColor: '#1f2937',
        ...(localSettings || {})
    };

    if (view === 'intro') {
        return (
            <IntroPage settings={displaySettings} onProceed={() => setView('capture')} owner={owner} currentFunnelId={funnel.id} />
        );
    }
    
    if (view === 'capture') {
        return (
            <DynamicLeadCapturePage 
                settings={displaySettings} 
                funnelName={funnel.name} 
                funnelId={funnel.id} 
                introVideoUrl={funnel.introVideoUrl} 
                showIntroVideo={funnel.showIntroVideo} 
                onLeadSubmit={handleLeadSubmit} 
                onInteraction={(type, details) => trackEvent(type, details)}
            />
        );
    }

    const currentStep = funnel.steps[currentStepIndex];

    return (
        <div className="bg-slate-50 min-h-screen font-sans">
            <div className="max-w-3xl w-full mx-auto md:py-6">
                
                {/* Header with Visual Progress - Desktop uses Card, Mobile is simple */}
                <div className="hidden md:block mb-4 text-center">
                    <h1 className="text-2xl font-black text-slate-800 mb-2">{funnel.name}</h1>
                    <FunnelProgress 
                        steps={funnel.steps} 
                        currentStepIndex={currentStepIndex} 
                        isCompleted={view === 'completed'}
                    />
                </div>

                {/* Mobile Header (Progress Only) */}
                <div className="md:hidden">
                    <FunnelProgress 
                        steps={funnel.steps} 
                        currentStepIndex={currentStepIndex} 
                        isCompleted={view === 'completed'}
                    />
                </div>

                {view === 'video' && (
                    <div className="md:px-4">
                        {/* Video Container - Edge-to-Edge on Mobile, Rounded on Desktop */}
                        <div className="relative group bg-black md:rounded-3xl overflow-hidden shadow-2xl">
                            {currentStep.videoUrl ? (
                                <CustomVideoPlayer 
                                    src={currentStep.videoUrl} 
                                    onEnded={handleVideoEnd}
                                    onMilestone={handleVideoMilestone}
                                />
                            ) : (
                                <div className="flex flex-col items-center justify-center h-[50vh] text-white bg-slate-900">
                                    <p className="text-gray-400 mb-4">لا يوجد فيديو</p>
                                    <button onClick={() => setIsVideoCompleted(true)} className="px-6 py-2 bg-white/10 rounded-full border border-white/20 hover:bg-white/20 transition">تجاوز (Debug)</button>
                                </div>
                            )}
                        </div>

                        {/* Video Details & Interaction - Mobile Padding */}
                        <div className="px-0 md:px-0">
                            {/* Comments Section */}
                            <Suspense fallback={<div className="h-20 bg-gray-100 rounded-xl animate-pulse mt-4 mx-4"></div>}>
                                <CommentsSection />
                            </Suspense>
                        </div>

                        {/* Call to Action Button - Sticky Bottom */}
                        {isVideoCompleted && (
                            <div className="fixed bottom-0 left-0 right-0 p-4 bg-white/95 backdrop-blur-xl border-t border-slate-200 shadow-[0_-10px_40px_-10px_rgba(0,0,0,0.1)] animate-fade-in-up z-50 flex justify-center pb-8 md:pb-6">
                                <button 
                                    onClick={proceedToQuiz} 
                                    className="bg-indigo-600 text-white w-full max-w-md py-4 rounded-xl font-bold text-lg shadow-lg shadow-indigo-200 active:scale-95 transition-all flex items-center justify-center gap-3"
                                >
                                    <span>الخطوة التالية</span>
                                    <PlayIcon className="w-5 h-5 rtl:rotate-180" />
                                </button>
                            </div>
                        )}
                        
                        {/* Spacing for fixed button */}
                        {isVideoCompleted && <div className="h-32"></div>}
                    </div>
                )}

                {view === 'quiz' && (
                    <div className="px-4 py-4 md:px-0">
                        <Suspense fallback={<LoadingFallback />}>
                            <Quiz questions={currentStep.questions} onComplete={handleStepComplete} />
                        </Suspense>
                    </div>
                )}

                {view === 'completed' && (
                    <div className="px-4 md:px-0 mt-8">
                        <div className="bg-white p-10 rounded-3xl text-center shadow-xl animate-fade-in-up border border-slate-100">
                            <div className="w-24 h-24 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner">
                                <CheckCircleIcon className="w-12 h-12 text-green-500" />
                            </div>
                            <h2 className="text-3xl font-black text-slate-800 mb-3">{t('congratsTitle')}</h2>
                            <p className="text-slate-500 mb-8 text-lg">{t('congratsMessage')}</p>
                            <div className="flex flex-col md:flex-row justify-center gap-4">
                                {funnel.ctaButtons.map((btn, i) => (
                                    <a 
                                        key={i} 
                                        href={ensureAbsoluteUrl(btn.url)} 
                                        target="_blank" 
                                        onClick={() => handleCtaClick(btn.label)}
                                        className="bg-indigo-600 text-white px-10 py-4 rounded-xl font-bold hover:bg-indigo-700 shadow-lg shadow-indigo-200 transition-transform hover:-translate-y-1 block md:inline-block"
                                    >
                                        {btn.label}
                                    </a>
                                ))}
                            </div>
                        </div>
                    </div>
                )}
            </div>
            {/* Chatbot */}
            <Suspense fallback={null}>
                <Chatbot instructions={funnel.chatbotInstructions || ''} provider={funnel.botProvider} apiKey={funnel.botApiKey} />
            </Suspense>
        </div>
    );
};

export default React.memo(FunnelView);
