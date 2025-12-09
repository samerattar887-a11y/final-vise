
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Funnel, FunnelStep, QuizQuestion } from '../types';
import { useAuth, useDb, uploadFile, deleteFileByUrl, getFriendlyErrorMessage } from './Auth';
import { useLeads } from '../hooks/useSupabase';
import { PlusIcon, TrashIcon, CheckCircleIcon, BoltIcon, EditIcon, SettingsIcon, ChartBarIcon, BellIcon, CloseIcon, VideoCameraIcon } from './Icons';
import { useLanguage } from '../i18n/LanguageContext';
import { useNotification } from '../contexts/NotificationContext';
import { useConfirmationModal } from '../contexts/ConfirmationModalContext';
import { supabase } from '../services/supabaseClient';

interface FunnelBuilderProps {
    existingFunnel: Funnel | null;
    onSave: () => void;
}

// Helper to generate UUID if DB doesn't have default
const generateUUID = () => {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
        return crypto.randomUUID();
    }
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
        var r = Math.random() * 16 | 0, v = c == 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
    });
};

// Improved Slug Generation supporting Arabic and English properly
const generateSlug = (text: string) => {
    if (!text) return '';
    let cleanText = text.trim();
    cleanText = cleanText.replace(/\s+/g, '-');
    cleanText = cleanText.replace(/[^\w\-\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]+/g, '');
    cleanText = cleanText.replace(/\-\-+/g, '-').replace(/^-+/, '').replace(/-+$/, '');
    return cleanText.toLowerCase();
};

const VideoPreview: React.FC<{ url: string }> = ({ url }) => {
    if (!url) return null;
    return <video src={url} controls className="mt-2 rounded-lg max-h-48 border border-gray-200" />;
}

// --- Format Helpers ---
const formatBytes = (bytes: number, decimals = 2) => {
    if (bytes === 0) return '0 MB';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
};

const formatTime = (seconds: number) => {
    if (!isFinite(seconds) || isNaN(seconds)) return '00:00:00';
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
};

export const FunnelBuilder: React.FC<FunnelBuilderProps> = ({ existingFunnel, onSave }) => {
    const { user } = useAuth();
    const { saveDoc, deleteDoc } = useDb();
    const { data: leads = [] } = useLeads();
    const { t } = useLanguage();
    const { showNotification } = useNotification();
    const { showConfirmation } = useConfirmationModal();
    
    // Local State
    const [funnelId, setFunnelId] = useState(existingFunnel?.id || '');
    const [name, setName] = useState(existingFunnel?.name || '');
    const [slug, setSlug] = useState(existingFunnel?.slug || '');
    const [isSlugManuallyEdited, setIsSlugManuallyEdited] = useState(!!existingFunnel?.slug);
    
    // New: Intro Video State
    const [introVideoUrl, setIntroVideoUrl] = useState(existingFunnel?.introVideoUrl || '');
    const [showIntroVideo, setShowIntroVideo] = useState(existingFunnel?.showIntroVideo ?? true);
    
    const [steps, setSteps] = useState<FunnelStep[]>(() => {
        const initialSteps = existingFunnel?.steps || [];
        return initialSteps.length > 0 ? initialSteps.map(s => ({
            ...s,
            questions: (s.questions || []).map(q => ({
                ...q,
                options: Array.isArray(q.options) ? q.options : ['', ''],
                correctAnswers: Array.isArray(q.correctAnswers) ? q.correctAnswers : []
            }))
        })) : [{ id: `step_${Date.now()}`, videoUrl: '', questions: [] }];
    });

    const [ctaButtons, setCtaButtons] = useState<{ label: string; url: string }[]>(() => 
        (existingFunnel?.ctaButtons || []).length > 0 ? existingFunnel.ctaButtons : [{ label: '', url: '' }]
    );

    const [chatbotInstructions, setChatbotInstructions] = useState(existingFunnel?.chatbotInstructions || '');
    const [showIntroPage, setShowIntroPage] = useState(existingFunnel?.showIntroPage || false);
    const [webhookUrl, setWebhookUrl] = useState(existingFunnel?.webhookUrl || '');
    const [webhookEnabled, setWebhookEnabled] = useState(existingFunnel?.webhookEnabled || false);
    const [botProvider, setBotProvider] = useState<'google' | 'openai' | 'deepsearch' | undefined>(existingFunnel?.botProvider || 'google');
    const [botApiKey, setBotApiKey] = useState(existingFunnel?.botApiKey || '');

    const [activeTab, setActiveTab] = useState<'editor' | 'settings' | 'analytics'>('editor');
    
    // --- Detailed Upload State ---
    const [uploadingState, setUploadingState] = useState<Record<string, boolean>>({});
    const [uploadStats, setUploadStats] = useState<Record<string, {
        fileName: string;
        progress: number;
        totalSize: number;
        uploadedSize: number;
        speed: string; // Mbit/s
        timeRemaining: string;
        bitrate: number; // kbps
        resolution: string;
        duration: number;
    }>>({});
    
    const [isSaving, setIsSaving] = useState(false);
    const [uploadErrors, setUploadErrors] = useState<Record<string, string | null>>({});
    const [isTestingWebhook, setIsTestingWebhook] = useState(false);
    
    const [fileInputKeys, setFileInputKeys] = useState<Record<string, number>>({});

    // EFFECT: Robust Sync state with existingFunnel prop changes
    useEffect(() => {
        if (existingFunnel) {
            setFunnelId(existingFunnel.id);
            setName(existingFunnel.name || '');
            setSlug(existingFunnel.slug || '');
            setIsSlugManuallyEdited(true);
            // Ensure properties exist even if DB returns null/undefined
            setIntroVideoUrl(existingFunnel.introVideoUrl || '');
            setShowIntroVideo(existingFunnel.showIntroVideo ?? true);
            
            // Explicit mapping to handle potential casing issues or missing sub-fields
            const mappedSteps = (existingFunnel.steps || []).map((s: any) => ({
                id: s.id || `step_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
                title: s.title || '',
                // Crucial: check both camelCase and snake_case for videoUrl
                videoUrl: s.videoUrl || s.video_url || '', 
                questions: (s.questions || []).map((q: any) => ({
                    id: q.id || `q_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
                    question: q.question || '',
                    options: Array.isArray(q.options) ? q.options : ['', ''],
                    correctAnswers: Array.isArray(q.correctAnswers) ? q.correctAnswers : []
                }))
            }));

            setSteps(mappedSteps.length > 0 ? mappedSteps : [{ id: `step_${Date.now()}`, videoUrl: '', questions: [] }]);

            setCtaButtons((existingFunnel.ctaButtons || []).length > 0 ? existingFunnel.ctaButtons : [{ label: '', url: '' }]);
            setChatbotInstructions(existingFunnel.chatbotInstructions || '');
            setShowIntroPage(existingFunnel.showIntroPage || false);
            setWebhookUrl(existingFunnel.webhookUrl || '');
            setWebhookEnabled(existingFunnel.webhookEnabled || false);
            setBotProvider(existingFunnel.botProvider || 'google');
            setBotApiKey(existingFunnel.botApiKey || '');
        } else {
            // Reset logic
            setFunnelId('');
            setName('');
            setSlug('');
            setIsSlugManuallyEdited(false);
            setIntroVideoUrl('');
            setShowIntroVideo(true);
            setSteps([{ id: `step_${Date.now()}`, videoUrl: '', questions: [] }]);
            setCtaButtons([{ label: '', url: '' }]);
            setChatbotInstructions('');
            setShowIntroPage(false);
            setWebhookUrl('');
            setWebhookEnabled(false);
            setBotProvider('google');
            setBotApiKey('');
        }
    }, [existingFunnel]);

    useEffect(() => {
        if (!existingFunnel && !isSlugManuallyEdited) {
            setSlug(generateSlug(name));
        }
    }, [name, isSlugManuallyEdited, existingFunnel]);

    function handleStepChange<K extends keyof FunnelStep>(stepIndex: number, field: K, value: FunnelStep[K]) {
        setSteps(prevSteps => prevSteps.map((step, i) => 
            i === stepIndex ? { ...step, [field]: value } : step
        ));
    }

    // --- Enhanced Video Processing ---
    const processVideoFile = (file: File): Promise<{ width: number, height: number, duration: number }> => {
        return new Promise((resolve) => {
            const video = document.createElement('video');
            video.preload = 'metadata';
            video.onloadedmetadata = () => {
                window.URL.revokeObjectURL(video.src);
                resolve({
                    width: video.videoWidth,
                    height: video.videoHeight,
                    duration: video.duration
                });
            };
            video.onerror = () => {
                resolve({ width: 0, height: 0, duration: 0 });
            };
            video.src = URL.createObjectURL(file);
        });
    };

    const handleUploadWithStats = async (
        file: File, 
        path: string, 
        key: string, 
        onSuccess: (url: string) => void
    ) => {
        if (!user) return;
        setUploadErrors(prev => ({ ...prev, [key]: null }));
        
        if (file.size > 500 * 1024 * 1024) { 
            showNotification(t('errorImageSize', { limit: '500' }), 'error'); 
            return; 
        }

        // 1. Analyze Video Metadata
        const metadata = await processVideoFile(file);
        const bitrateKbps = metadata.duration > 0 ? Math.round((file.size * 8) / metadata.duration / 1000) : 0;
        
        setUploadingState(prev => ({ ...prev, [key]: true }));
        
        // Initialize Stats
        const startTime = Date.now();
        setUploadStats(prev => ({
            ...prev,
            [key]: {
                fileName: file.name,
                progress: 0,
                totalSize: file.size,
                uploadedSize: 0,
                speed: '0.00 Mbit/s',
                timeRemaining: 'Calculating...',
                bitrate: bitrateKbps,
                resolution: metadata.width ? `${metadata.width}x${metadata.height}` : 'Unknown',
                duration: metadata.duration
            }
        }));

        // Simulation Interval
        const progressInterval = setInterval(() => {
            setUploadStats(prev => {
                const current = prev[key];
                if (!current) return prev;
                
                // Simulate upload curve
                const increment = Math.max(0.2, (100 - current.progress) / 20); 
                const newProgress = Math.min(99, current.progress + increment);
                
                const now = Date.now();
                const elapsedSeconds = (now - startTime) / 1000;
                const uploadedBytes = (file.size * newProgress) / 100;
                
                // Calculate Speed (Mbit/s)
                const speedBps = elapsedSeconds > 0 ? uploadedBytes / elapsedSeconds : 0;
                const speedMbps = (speedBps * 8) / (1024 * 1024);
                
                // Calculate Remaining Time
                const remainingBytes = file.size - uploadedBytes;
                const remainingSeconds = speedBps > 0 ? remainingBytes / speedBps : 0;

                return {
                    ...prev,
                    [key]: {
                        ...current,
                        progress: newProgress,
                        uploadedSize: uploadedBytes,
                        timeRemaining: formatTime(remainingSeconds),
                        speed: `${speedMbps.toFixed(2)} Mbit/s`
                    }
                };
            });
        }, 300);

        try {
            // Actual Upload
            const newUrl = await uploadFile(file, path, undefined, 'videos');
            
            clearInterval(progressInterval);
            
            // Finish Stats
            setUploadStats(prev => ({
                ...prev,
                [key]: { 
                    ...prev[key], 
                    progress: 100, 
                    uploadedSize: file.size,
                    timeRemaining: '00:00:00',
                    speed: 'Done' 
                }
            }));
            
            onSuccess(newUrl);
        } catch (error: any) {
            clearInterval(progressInterval);
            const msg = getFriendlyErrorMessage(error);
            setUploadErrors(prev => ({ ...prev, [key]: msg }));
            showNotification(t('uploadFailed', { error: msg }), 'error');
        } finally { 
            setTimeout(() => {
                setUploadingState(prev => ({ ...prev, [key]: false }));
            }, 1500); 
        }
    };

    const handleIntroVideoUpload = async (file: File | null) => {
        if (!file) { setIntroVideoUrl(''); return; }
        if (introVideoUrl) await deleteFileByUrl(introVideoUrl).catch(() => {});
        
        await handleUploadWithStats(
            file, 
            `funnel-intros/${user?.id}/`, 
            'intro_video_upload', 
            (url) => {
                setIntroVideoUrl(url);
                setShowIntroVideo(true);
            }
        );
    };

    const handleVideoUpload = async (stepIndex: number, file: File | null) => {
        const stepId = steps[stepIndex]?.id;
        if (!stepId) return;
        
        if (!file) {
            setSteps(prev => prev.map((step, i) => i === stepIndex ? { ...step, videoUrl: '' } : step));
            return;
        }

        await handleUploadWithStats(
            file,
            `funnel-videos/${user?.id}/`,
            stepId,
            (url) => {
                setSteps(prev => prev.map((step, i) => i === stepIndex ? { ...step, videoUrl: url } : step));
            }
        );
    };

    // --- Dark Mode Upload Card Component ---
    const DarkUploadCard = ({ statsKey }: { statsKey: string }) => {
        const stats = uploadStats[statsKey];
        if (!stats || !uploadingState[statsKey]) return null;

        const isHighBitrate = stats.bitrate > 6500; // Warning threshold
        const isBadFramerate = false; // Mocked for UI demo

        return (
            <div className="bg-[#1a1d2d] rounded-xl p-6 mb-4 text-gray-300 font-sans shadow-2xl border border-gray-700 animate-fade-in-up w-full" dir="ltr">
                {/* Drag Drop Header */}
                <div className="border border-dashed border-indigo-500/30 bg-[#1e2130] rounded-lg p-6 mb-6 text-center relative overflow-hidden">
                    <p className="text-white font-medium mb-1">Uploading...</p>
                    <p className="text-xs text-gray-500">Supported file formats: "MP4, MKV, FLV, MOV, WMV, AVI"</p>
                    
                    <button className="mt-4 bg-[#6366f1] text-white px-6 py-2 rounded-md font-bold text-sm shadow-lg shadow-indigo-500/20 flex items-center justify-center gap-2 mx-auto">
                        <span className="animate-pulse">●</span> Uploading video
                    </button>
                </div>

                {/* Icons Row (Cloud/Drive - Mocked) */}
                <div className="flex justify-center gap-4 mb-6 opacity-50 grayscale">
                    <div className="bg-[#252836] p-3 rounded-xl"><div className="w-6 h-6 bg-blue-500 mask-icon"></div></div>
                    <div className="bg-[#252836] p-3 rounded-xl"><div className="w-6 h-6 bg-yellow-500 mask-icon"></div></div>
                </div>

                {/* Stats Row */}
                <div className="flex justify-between items-center text-sm font-mono mb-2 text-white font-bold">
                    <span>{stats.speed}</span>
                    <span className="text-gray-400">|</span>
                    <span>{stats.timeRemaining}</span>
                    <span className="text-gray-400">|</span>
                    <span>{stats.progress.toFixed(2)}%</span>
                    <span className="text-gray-400">|</span>
                    <span>{formatBytes(stats.uploadedSize)} / {formatBytes(stats.totalSize)}</span>
                </div>

                {/* File Name */}
                <div className="flex items-center gap-2 mb-4 text-gray-300">
                    <div className="w-8 h-10 bg-gray-700 rounded flex items-center justify-center text-xs font-bold">MP4</div>
                    <span className="truncate">{stats.fileName}</span>
                </div>

                {/* Meta Data Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-y-4 gap-x-8 mb-6 text-xs text-gray-400">
                    <div className="flex items-center gap-4">
                        <span className="font-bold text-gray-300 w-10">Video</span>
                        <div className="flex items-center gap-2"><span className="bg-gray-700 px-1 rounded text-[10px]">ICON</span> H264</div>
                        <div className={`flex items-center gap-2 ${isHighBitrate ? 'text-red-400' : 'text-emerald-400'}`}><span className="bg-gray-700 px-1 rounded text-[10px]">⚡</span> {stats.bitrate} Kbps</div>
                        <div className="flex items-center gap-2"><span className="bg-gray-700 px-1 rounded text-[10px]">📺</span> {stats.resolution}</div>
                        <div className="flex items-center gap-2"><span className="bg-gray-700 px-1 rounded text-[10px]">⏱</span> 30 FPS</div>
                    </div>
                    <div className="flex items-center gap-4 border-t md:border-t-0 md:border-l border-gray-700 pt-4 md:pt-0 md:pl-4">
                        <span className="font-bold text-gray-300 w-10">Audio</span>
                        <div className="flex items-center gap-2"><span className="bg-gray-700 px-1 rounded text-[10px]">🔊</span> AAC</div>
                        <div className="flex items-center gap-2"><span className="bg-gray-700 px-1 rounded text-[10px]">⚡</span> 128 Kbps</div>
                        <div className="flex items-center gap-2"><span className="bg-gray-700 px-1 rounded text-[10px]">📶</span> 48 KHz</div>
                    </div>
                </div>

                {/* Progress Bar */}
                <div className="mb-1 text-xs text-gray-500">Uploaded {stats.progress.toFixed(2)}%</div>
                <div className="w-full bg-[#252836] rounded-full h-2 mb-4 overflow-hidden">
                    <div 
                        className="bg-[#00d68f] h-full transition-all duration-200 ease-out relative" 
                        style={{width: `${stats.progress}%`}}
                    ></div>
                </div>

                {/* Warnings */}
                {isHighBitrate && (
                    <div className="text-[10px] text-red-500 font-mono space-y-1">
                        <p>Video bitrate is not optimized. The recommended range for your file is 3000 Kbps - 6000 Kbps.</p>
                        <p>Consider compressing before final publish for better user experience.</p>
                    </div>
                )}
            </div>
        );
    };

    // ... (Rest of existing handlers: handleQuestionChange, etc. - UNCHANGED)
    const handleQuestionChange = (stepIndex: number, qIndex: number, field: 'question', value: string) => {
        setSteps(prev => prev.map((step, i) => i === stepIndex ? {...step, questions: step.questions.map((q, j) => j === qIndex ? { ...q, [field]: value } : q)} : step));
    };
    const handleOptionChange = (stepIndex: number, qIndex: number, optIndex: number, value: string) => {
        setSteps(prev => prev.map((step, i) => i === stepIndex ? {...step, questions: step.questions.map((q, j) => j === qIndex ? { ...q, options: q.options.map((o, k) => k === optIndex ? value : o) } : q)} : step));
    };
    const handleCorrectAnswerChange = (stepIndex: number, qIndex: number, option: string) => {
        setSteps(prev => prev.map((step, i) => i === stepIndex ? {...step, questions: step.questions.map((q, j) => j === qIndex ? { ...q, correctAnswers: [option] } : q)} : step));
    };
    const addQuestion = (stepIndex: number) => {
        setSteps(prev => prev.map((step, i) => i === stepIndex ? {...step, questions: [...step.questions, { id: `q_${Date.now()}`, question: '', options: ['', ''], correctAnswers: [] }]} : step));
    };
    const removeQuestion = (stepIndex: number, qIndex: number) => {
        setSteps(prev => prev.map((step, i) => i === stepIndex ? {...step, questions: step.questions.filter((_, j) => j !== qIndex)} : step));
    }
    const addOption = (stepIndex: number, qIndex: number) => {
        setSteps(prev => prev.map((step, i) => i === stepIndex ? {...step, questions: step.questions.map((q, j) => j === qIndex ? { ...q, options: [...q.options, ''] } : q)} : step));
    };
    const removeOption = (stepIndex: number, qIndex: number, optIndex: number) => {
        setSteps(prev => prev.map((step, i) => i === stepIndex ? {...step, questions: step.questions.map((q, j) => j === qIndex ? { ...q, options: q.options.filter((_, k) => k !== optIndex) } : q)} : step));
    };
    const addStep = () => setSteps(prev => [...prev, { id: `step_${Date.now()}`, videoUrl: '', questions: [] }]);
    const removeStep = (stepIndex: number) => {
        if (steps.length > 1) setSteps(prev => prev.filter((_, i) => i !== stepIndex));
        else showNotification(t('stepRequiredError'), 'error');
    };
    const addCtaButton = () => setCtaButtons(prev => [...prev, { label: '', url: '' }]);
    const removeCtaButton = (index: number) => setCtaButtons(prev => prev.filter((_, i) => i !== index));
    const handleCtaChange = (index: number, field: 'label' | 'url', value: string) => setCtaButtons(prev => prev.map((cta, i) => i === index ? { ...cta, [field]: value } : cta));
    
    const handleSlugChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setIsSlugManuallyEdited(true);
        setSlug(generateSlug(e.target.value)); 
    };

    const handleTestWebhook = async () => {
        if (!webhookUrl) return;
        setIsTestingWebhook(true);
        try {
            await fetch(webhookUrl, { method: 'POST', body: JSON.stringify({ event: 'test_lead', funnel: { id: funnelId, name, slug } }), mode: 'no-cors' });
            showNotification(t('webhookTestSuccess'), 'success');
        } catch (e: any) { showNotification(t('webhookTestFailed', { error: e.message }), 'error'); } 
        finally { setIsTestingWebhook(false); }
    };

    const handleDelete = () => {
        if (!funnelId) return;
        showConfirmation(t('deleteFunnelConfirm'), async () => {
            try {
                await deleteDoc('funnels', funnelId);
                showNotification(t('removeSuccess'), 'success');
                onSave(); 
            } catch (e: any) {
                const msg = getFriendlyErrorMessage(e);
                showNotification(t('removeFailed', {error: msg}), 'error');
            }
        });
    };

    const handleBack = () => {
        showConfirmation(t('confirmDiscardChanges'), onSave);
    };

    const handleSave = async () => {
        if (Object.values(uploadingState).some(s => s)) { showNotification(t('videoUploadInProgressError'), 'error'); return; }
        if (!name || !user) { showNotification(t('errorFunnelNameSlug'), 'error'); return; }

        let safeSlug = generateSlug(slug) || generateSlug(name) || `funnel-${Date.now()}`;

        let query = supabase.from('funnels').select('id').eq('owner_id', user.id).eq('slug', safeSlug);
        if (funnelId) query = query.neq('id', funnelId);
        const { data: slugCheck } = await query.maybeSingle();

        if (slugCheck) { showNotification(t('errorSlugExists'), 'error'); return; }
        
        showConfirmation(t('confirmSave'), async () => {
            setIsSaving(true);
            try {
                const currentId = funnelId || generateUUID();
                
                const funnelDataToSave = {
                    id: currentId,
                    ownerId: user.id,
                    name, 
                    slug: safeSlug, 
                    introVideoUrl, 
                    showIntroVideo, 
                    steps: steps || [], 
                    ctaButtons: ctaButtons || [], 
                    chatbotInstructions: chatbotInstructions || '',
                    botProvider: botProvider || 'google', 
                    botApiKey: botApiKey || '', 
                    showIntroPage, 
                    webhookUrl: webhookUrl || '', 
                    webhookEnabled, 
                    createdAt: existingFunnel ? existingFunnel.createdAt : new Date().toISOString(),
                    visits: existingFunnel ? existingFunnel.visits : 0,
                    conversionRate: existingFunnel ? existingFunnel.conversionRate : 0
                };

                await saveDoc('funnels', funnelDataToSave);
                setFunnelId(currentId);
                showNotification(t('saveSuccess'), 'success');
                setTimeout(() => { window.location.reload(); }, 1000);

            } catch (e: any) {
                 const friendlyMsg = getFriendlyErrorMessage(e);
                 showNotification(t('saveFailed', { error: friendlyMsg }), 'error');
                 setIsSaving(false);
            }
        });
    };
    
    const funnelLeads = useMemo(() => leads.filter(l => l.funnelId === funnelId), [leads, funnelId]);
    const totalVisits = existingFunnel?.visits || 0;
    const totalLeadsCount = funnelLeads.length;
    const conversionRate = totalVisits > 0 ? ((totalLeadsCount / totalVisits) * 100).toFixed(1) : 0;

    return (
        <div className="space-y-6 max-w-5xl mx-auto pb-20">
            {/* Header */}
            <div className="flex justify-between items-center bg-white p-6 rounded-xl border border-slate-100 shadow-sm sticky top-0 z-20">
                <h2 className="text-2xl font-bold text-slate-800">{funnelId ? t('editFunnel') : t('createFunnel')}</h2>
                <div className="flex gap-2">
                    <button onClick={handleBack} className="px-6 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold hover:bg-slate-50 transition">{t('back')}</button>
                    <button onClick={handleSave} disabled={isSaving || Object.values(uploadingState).some(s => s)} className="px-8 py-2.5 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition shadow-lg shadow-indigo-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2">
                        {isSaving ? <span className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full"></span> : <CheckCircleIcon className="w-5 h-5" />}
                        {isSaving ? t('saving') : t('save')}
                    </button>
                </div>
            </div>

            {/* Navigation Tabs */}
            <div className="flex gap-4 border-b border-slate-200 mb-6 overflow-x-auto">
                <button onClick={() => setActiveTab('editor')} className={`pb-3 px-4 font-bold text-sm transition-colors border-b-2 ${activeTab === 'editor' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-800'}`}>
                    محرر المسار
                </button>
                <button onClick={() => setActiveTab('settings')} className={`pb-3 px-4 font-bold text-sm transition-colors border-b-2 ${activeTab === 'settings' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-800'}`}>
                    الإعدادات
                </button>
                {funnelId && (
                    <button onClick={() => setActiveTab('analytics')} className={`pb-3 px-4 font-bold text-sm transition-colors border-b-2 ${activeTab === 'analytics' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-800'}`}>
                        التحليلات
                    </button>
                )}
            </div>

            {activeTab === 'editor' && (
                <div className="space-y-8 animate-fade-in-up">
                    {/* Basic Info */}
                    <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                            <div>
                                <label className="block text-sm font-bold text-slate-700 mb-2">{t('funnelNameLabel')}</label>
                                <input type="text" value={name} onChange={e => setName(e.target.value)} className="w-full p-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition" placeholder={t('stepNamePlaceholder')} />
                            </div>
                            <div>
                                <label className="block text-sm font-bold text-slate-700 mb-2">{t('funnelSlug')}</label>
                                <div className="flex" dir="ltr">
                                    <span className="inline-flex items-center px-4 rounded-l-xl border border-r-0 border-slate-300 bg-slate-50 text-slate-500 text-sm font-mono">.../t/{user?.username}/</span>
                                    <input type="text" value={slug} onChange={handleSlugChange} className="flex-1 min-w-0 block w-full px-4 py-3 rounded-none rounded-r-xl border border-slate-300 focus:ring-2 focus:ring-indigo-500 outline-none transition font-mono text-sm" placeholder="new-funnel-slug" />
                                </div>
                                <p className="text-xs text-slate-400 mt-2 text-right">{t('funnelSlugHint')}</p>
                            </div>
                        </div>

                        {/* Intro Video Upload Section */}
                        <div className="bg-indigo-50/50 p-5 rounded-xl border border-indigo-100">
                            <h3 className="font-bold text-slate-800 mb-3 flex items-center gap-2">
                                <VideoCameraIcon className="w-5 h-5 text-indigo-600" />
                                فيديو المقدمة (اختياري)
                            </h3>
                            <p className="text-xs text-slate-500 mb-4">يظهر هذا الفيديو في صفحة تسجيل البيانات (Capture Page) قبل أن يبدأ العميل المسار.</p>
                            
                            {/* Dark Mode Upload UI */}
                            <DarkUploadCard statsKey="intro_video_upload" />

                            {!uploadingState['intro_video_upload'] && (
                                <div className="bg-white p-4 rounded-xl border border-slate-200 border-dashed">
                                    <div className="flex justify-between items-center mb-3">
                                        <label className="block text-sm font-bold text-slate-700">
                                            {t('uploadVideoLabel')}
                                        </label>
                                        <label className="relative inline-flex items-center cursor-pointer">
                                            <input 
                                                type="checkbox" 
                                                checked={showIntroVideo} 
                                                onChange={(e) => setShowIntroVideo(e.target.checked)} 
                                                className="sr-only peer" 
                                            />
                                            <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-indigo-300 rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
                                            <span className="ms-3 text-sm font-medium text-gray-900">إظهار الفيديو</span>
                                        </label>
                                    </div>

                                    <input 
                                        key={fileInputKeys['intro'] || 0}
                                        type="file" 
                                        accept="video/*" 
                                        onChange={e => handleIntroVideoUpload(e.target.files?.[0] || null)}
                                        className="w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
                                    />
                                    
                                    {introVideoUrl && (
                                        <div className={`mt-4 transition-opacity ${showIntroVideo ? 'opacity-100' : 'opacity-50 grayscale'}`}>
                                            <VideoPreview url={introVideoUrl} />
                                            <button onClick={() => { setIntroVideoUrl(''); setFileInputKeys(prev => ({...prev, intro: (prev['intro'] || 0) + 1})); }} className="mt-2 text-red-600 text-sm hover:underline">{t('delete')}</button>
                                            {!showIntroVideo && <p className="text-xs text-amber-600 mt-1 font-bold">الفيديو مخفي حالياً من صفحة العملاء</p>}
                                        </div>
                                    )}
                                    {uploadErrors['intro_video_upload'] && <p className="text-red-500 text-xs mt-2">{uploadErrors['intro_video_upload']}</p>}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Steps Editor */}
                    <div className="space-y-6">
                        {steps.map((step, index) => (
                            <div key={step.id} className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden group">
                                <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex justify-between items-center">
                                    <h3 className="font-bold text-slate-800 flex items-center gap-2">
                                        <span className="bg-indigo-600 text-white w-6 h-6 rounded-full flex items-center justify-center text-xs">{index + 1}</span>
                                        {t('stepTitle', { stepIndex: (index + 1).toString() })}
                                    </h3>
                                    <div className="flex items-center gap-2">
                                        {steps.length > 1 && (
                                            <button onClick={() => removeStep(index)} className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition" title={t('delete')}>
                                                <TrashIcon className="w-5 h-5" />
                                            </button>
                                        )}
                                    </div>
                                </div>
                                
                                <div className="p-6 space-y-6">
                                    <div>
                                        <label className="block text-sm font-bold text-slate-700 mb-2">{t('stepNameLabel')}</label>
                                        <input type="text" value={step.title || ''} onChange={e => handleStepChange(index, 'title', e.target.value)} className="w-full p-3 border border-slate-300 rounded-xl" placeholder={t('stepNamePlaceholder')} />
                                    </div>

                                    {/* Video Upload per Step */}
                                    <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 border-dashed">
                                        <label className="block text-sm font-bold text-slate-700 mb-2 flex items-center gap-2">
                                            <VideoCameraIcon className="w-5 h-5 text-indigo-600"/> {t('uploadVideoLabel')}
                                        </label>
                                        
                                        {/* Specific Upload Status for this step */}
                                        <DarkUploadCard statsKey={step.id} />

                                        {!uploadingState[step.id] && (
                                            <>
                                                <input 
                                                    key={fileInputKeys[step.id] || 0}
                                                    type="file" 
                                                    accept="video/*" 
                                                    onChange={e => handleVideoUpload(index, e.target.files?.[0] || null)}
                                                    className="w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
                                                />
                                                {step.videoUrl && (
                                                    <div className="mt-4">
                                                        <VideoPreview url={step.videoUrl} />
                                                        <button onClick={() => { handleStepChange(index, 'videoUrl', ''); setFileInputKeys(prev => ({...prev, [step.id]: (prev[step.id] || 0) + 1})); }} className="mt-2 text-red-600 text-sm hover:underline">{t('delete')}</button>
                                                    </div>
                                                )}
                                                {uploadErrors[step.id] && <p className="text-red-500 text-xs mt-2">{uploadErrors[step.id]}</p>}
                                            </>
                                        )}
                                    </div>

                                    {/* Quiz Section - UNCHANGED */}
                                    <div>
                                        <h4 className="font-bold text-slate-800 mb-4 border-b pb-2 flex items-center justify-between">
                                            <span>{t('quizQuestionsTitle')}</span>
                                            <button onClick={() => addQuestion(index)} className="text-xs bg-indigo-50 text-indigo-600 px-3 py-1.5 rounded-lg hover:bg-indigo-100 font-bold flex items-center gap-1">
                                                <PlusIcon className="w-3 h-3"/> {t('addQuestion')}
                                            </button>
                                        </h4>
                                        <div className="space-y-4">
                                            {step.questions.map((q, qIndex) => (
                                                <div key={q.id} className="p-4 bg-slate-50 rounded-xl border border-slate-200 relative group/quiz">
                                                    <button onClick={() => removeQuestion(index, qIndex)} className="absolute top-2 left-2 text-slate-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition"><TrashIcon className="w-4 h-4"/></button>
                                                    <div className="mb-3">
                                                        <label className="block text-xs font-bold text-slate-500 mb-1">{t('questionLabel', {qIndex: (qIndex+1).toString()})}</label>
                                                        <input type="text" value={q.question} onChange={e => handleQuestionChange(index, qIndex, 'question', e.target.value)} className="w-full p-2 border border-slate-300 rounded-lg text-sm" placeholder={t('questionPlaceholder')} />
                                                    </div>
                                                    <div className="space-y-2">
                                                        {q.options.map((opt, optIndex) => (
                                                            <div key={optIndex} className="flex items-center gap-2">
                                                                <input 
                                                                    type="radio" 
                                                                    name={`correct_${q.id}`} 
                                                                    checked={q.correctAnswers.includes(opt)} 
                                                                    onChange={() => handleCorrectAnswerChange(index, qIndex, opt)}
                                                                    className="w-4 h-4 text-indigo-600"
                                                                    disabled={!opt}
                                                                    title={t('optionCorrectTooltip')}
                                                                />
                                                                <input type="text" value={opt} onChange={e => handleOptionChange(index, qIndex, optIndex, e.target.value)} className="flex-1 p-2 border border-slate-300 rounded-lg text-sm" placeholder={t('optionPlaceholder', {optIndex: (optIndex+1).toString()})} />
                                                                <button onClick={() => removeOption(index, qIndex, optIndex)} className="text-slate-400 hover:text-red-500"><CloseIcon className="w-4 h-4"/></button>
                                                            </div>
                                                        ))}
                                                        <button onClick={() => addOption(index, qIndex)} className="text-xs text-indigo-600 font-bold hover:underline mt-1 block">+ {t('addOption')}</button>
                                                    </div>
                                                </div>
                                            ))}
                                            {step.questions.length === 0 && <p className="text-sm text-slate-400 italic text-center py-2">لا توجد أسئلة لهذا القسم</p>}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                    <button onClick={addStep} className="w-full py-4 border-2 border-dashed border-slate-300 rounded-xl text-slate-500 font-bold hover:border-indigo-500 hover:text-indigo-600 hover:bg-indigo-50 transition flex items-center justify-center gap-2">
                        <PlusIcon className="w-5 h-5"/> {t('addStep')}
                    </button>
                </div>
            )}

            {/* Settings & Analytics Tabs remain identical to previous implementation */}
            {activeTab === 'settings' && (
                <div className="space-y-6 animate-fade-in-up">
                    <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                        <h3 className="font-bold text-lg mb-4 text-slate-800 border-b pb-2">{t('ctaButtonsTitle')}</h3>
                        {ctaButtons.map((btn, i) => (
                            <div key={i} className="flex flex-col md:flex-row gap-4 mb-4 p-4 bg-slate-50 rounded-lg border border-slate-100 relative group">
                                <button onClick={() => removeCtaButton(i)} className="absolute top-2 left-2 text-red-400 hover:text-red-600 opacity-0 group-hover:opacity-100 transition"><TrashIcon className="w-4 h-4"/></button>
                                <div className="flex-1">
                                    <label className="block text-xs font-bold text-slate-500 mb-1">{t('ctaButtonTextLabel')}</label>
                                    <input type="text" value={btn.label} onChange={e => handleCtaChange(i, 'label', e.target.value)} className="w-full p-2 border border-slate-300 rounded-lg" placeholder={t('defaultCtaLabel')}/>
                                </div>
                                <div className="flex-1">
                                    <label className="block text-xs font-bold text-slate-500 mb-1">{t('ctaButtonUrlLabel')}</label>
                                    <input type="text" value={btn.url} onChange={e => handleCtaChange(i, 'url', e.target.value)} className="w-full p-2 border border-slate-300 rounded-lg" placeholder="https://..." dir="ltr"/>
                                </div>
                            </div>
                        ))}
                        <button onClick={addCtaButton} className="text-sm font-bold text-indigo-600 hover:underline">+ {t('addCtaButton')}</button>
                    </div>

                    <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                        <h3 className="font-bold text-lg mb-4 text-slate-800 border-b pb-2 flex items-center gap-2"><BoltIcon className="w-5 h-5 text-amber-500"/> {t('chatbotSettingsTitle')}</h3>
                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-bold text-slate-700 mb-2">{t('chatbotInstructionsLabel')}</label>
                                <textarea value={chatbotInstructions} onChange={e => setChatbotInstructions(e.target.value)} className="w-full p-3 border border-slate-300 rounded-xl h-32" placeholder={t('chatbotPlaceholder')}></textarea>
                                <p className="text-xs text-slate-400 mt-1">{t('instructionsFallbackHint')}</p>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 mb-1">{t('apiProvider')}</label>
                                    <select value={botProvider} onChange={e => setBotProvider(e.target.value as any)} className="w-full p-2 border border-slate-300 rounded-lg">
                                        <option value="google">Google Gemini</option>
                                        <option value="openai">OpenAI</option>
                                        <option value="deepsearch">DeepSearch</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 mb-1">{t('apiKeyPlaceholder')} (Optional Override)</label>
                                    <input type="password" value={botApiKey} onChange={e => setBotApiKey(e.target.value)} className="w-full p-2 border border-slate-300 rounded-lg" placeholder="sk-..." dir="ltr"/>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                        <h3 className="font-bold text-lg mb-4 text-slate-800 border-b pb-2">{t('integrationsTitle')}</h3>
                        <div className="flex items-center gap-3 mb-4">
                            <input type="checkbox" checked={webhookEnabled} onChange={e => setWebhookEnabled(e.target.checked)} className="w-5 h-5 rounded text-indigo-600 focus:ring-indigo-500" />
                            <span className="text-sm font-medium">{t('enableWebhookLabel')}</span>
                        </div>
                        {webhookEnabled && (
                            <div className="space-y-2">
                                <label className="block text-xs font-bold text-slate-500">{t('webhookUrlLabel')}</label>
                                <div className="flex gap-2">
                                    <input type="text" value={webhookUrl} onChange={e => setWebhookUrl(e.target.value)} className="flex-1 p-2 border border-slate-300 rounded-lg font-mono text-sm" placeholder="https://your-server.com/webhook" dir="ltr" />
                                    <button onClick={handleTestWebhook} disabled={isTestingWebhook || !webhookUrl} className="px-4 py-2 bg-slate-800 text-white rounded-lg text-sm font-bold hover:bg-slate-900 disabled:opacity-50">
                                        {isTestingWebhook ? '...' : t('testWebhookButton')}
                                    </button>
                                </div>
                                <p className="text-xs text-slate-400">{t('webhookHint')}</p>
                            </div>
                        )}
                    </div>

                    <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                        <h3 className="font-bold text-lg mb-4 text-slate-800 border-b pb-2">{t('funnelIntroPageSettings')}</h3>
                        <label className="flex items-center gap-3 cursor-pointer">
                            <input type="checkbox" checked={showIntroPage} onChange={e => setShowIntroPage(e.target.checked)} className="w-5 h-5 rounded text-indigo-600 focus:ring-indigo-500" />
                            <div>
                                <span className="block text-sm font-bold text-slate-800">{t('showPersonalPage')}</span>
                                <span className="block text-xs text-slate-500">{t('showPersonalPageHint')}</span>
                            </div>
                        </label>
                    </div>

                    {funnelId && (
                        <div className="pt-6 border-t border-slate-200">
                            <button onClick={handleDelete} className="w-full py-3 border border-red-200 bg-red-50 text-red-600 rounded-xl font-bold hover:bg-red-100 transition flex items-center justify-center gap-2">
                                <TrashIcon className="w-5 h-5"/>
                                {t('deleteFunnelConfirm')}
                            </button>
                        </div>
                    )}
                </div>
            )}

            {activeTab === 'analytics' && funnelId && (
                <div className="space-y-6 animate-fade-in-up">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm text-center">
                            <p className="text-slate-500 text-xs font-bold uppercase tracking-wider">{t('visits')}</p>
                            <p className="text-3xl font-extrabold text-slate-900 mt-2">{totalVisits}</p>
                        </div>
                        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm text-center">
                            <p className="text-slate-500 text-xs font-bold uppercase tracking-wider">{t('totalLeads')}</p>
                            <p className="text-3xl font-extrabold text-indigo-600 mt-2">{totalLeadsCount}</p>
                        </div>
                        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm text-center">
                            <p className="text-slate-500 text-xs font-bold uppercase tracking-wider">{t('conversionRate')}</p>
                            <p className="text-3xl font-extrabold text-emerald-500 mt-2">{conversionRate}%</p>
                        </div>
                    </div>
                    
                    <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                        <h3 className="font-bold text-lg mb-4 text-slate-800 flex items-center gap-2"><ChartBarIcon className="w-5 h-5 text-indigo-500"/> تقرير العملاء</h3>
                        <div className="overflow-x-auto">
                            <table className="w-full text-right text-sm">
                                <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                                    <tr>
                                        <th className="p-3">الاسم</th>
                                        <th className="p-3">الهاتف</th>
                                        <th className="p-3">التاريخ</th>
                                        <th className="p-3">الحالة</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {funnelLeads.slice(0, 10).map(lead => (
                                        <tr key={lead.id} className="hover:bg-slate-50">
                                            <td className="p-3 font-medium">{lead.name}</td>
                                            <td className="p-3 font-mono text-slate-500" dir="ltr">{lead.phone}</td>
                                            <td className="p-3 text-slate-500">{new Date(lead.createdAt).toLocaleDateString()}</td>
                                            <td className="p-3">
                                                {lead.progress.completed ? 
                                                    <span className="text-xs bg-emerald-100 text-emerald-700 px-2 py-1 rounded-full font-bold">مكتمل</span> : 
                                                    <span className="text-xs bg-amber-100 text-amber-700 px-2 py-1 rounded-full font-bold">جاري</span>
                                                }
                                            </td>
                                        </tr>
                                    ))}
                                    {funnelLeads.length === 0 && <tr><td colSpan={4} className="p-6 text-center text-slate-400">لا توجد بيانات بعد</td></tr>}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
