
import React, { useState, useEffect, useRef } from 'react';
import { useAuth, useDb } from './Auth';
import { UserRole } from '../types';
import { useLanguage } from '../i18n/LanguageContext';
import { useNotification } from '../contexts/NotificationContext';
import { useConfirmationModal } from '../contexts/ConfirmationModalContext';
import { BellIcon } from './Icons';

const Settings: React.FC = () => {
    const { user } = useAuth();
    const { generalSettings, saveDoc, loading: dbLoading } = useDb();
    const { t } = useLanguage();
    const { showNotification } = useNotification();
    const { showConfirmation } = useConfirmationModal();

    const [tempSettings, setTempSettings] = useState(generalSettings);
    const [isSavingGeneral, setIsSavingGeneral] = useState(false);
    
    // Notification Preferences State
    const [notifyNewLeads, setNotifyNewLeads] = useState(true);
    const [notifyConversion, setNotifyConversion] = useState(true);

    const isInitialized = useRef(false);

    useEffect(() => {
        if (!dbLoading && !isInitialized.current) {
             setTempSettings(generalSettings);
             isInitialized.current = true;
        }
        
        // Load local preferences
        const savedPrefs = localStorage.getItem('notification_prefs');
        if (savedPrefs) {
            const prefs = JSON.parse(savedPrefs);
            setNotifyNewLeads(prefs.leads ?? true);
            setNotifyConversion(prefs.conversions ?? true);
        }
    }, [generalSettings, dbLoading]);

    // Backup ID sync for General Settings (Singleton)
    useEffect(() => {
        if (generalSettings?.id && !tempSettings.id) {
             // Only sync ID if missing to avoid overwriting user edits
             setTempSettings(prev => ({ ...prev, id: generalSettings.id }));
        }
    }, [generalSettings, tempSettings.id]);

    const handleGeneralSave = async () => {
        showConfirmation(t('confirmSave'), async () => {
            setIsSavingGeneral(true);
            try {
                // saveDoc now returns the saved object including the new ID
                const savedData = await saveDoc('generalSettings', tempSettings);
                if (savedData) {
                    setTempSettings(savedData);
                }
                
                // Save Notification Prefs Locally
                localStorage.setItem('notification_prefs', JSON.stringify({
                    leads: notifyNewLeads,
                    conversions: notifyConversion
                }));

                showNotification(t('settingsSaved'), 'success');
                
                // Refresh page after short delay
                setTimeout(() => {
                    window.location.reload();
                }, 1000);

            } catch (e: any) {
                const errorMsg = e.message || String(e);
                showNotification(t('settingsSaveFailed', { error: errorMsg }), 'error');
                setIsSavingGeneral(false);
            }
        });
    };

    const calculateRemainingDays = () => {
        if (!user || !user.subscriptionEndDate) return null;
        const endDate = new Date(user.subscriptionEndDate);
        const today = new Date();
        const diffTime = endDate.getTime() - today.getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        return diffDays;
    };

    const remainingDays = calculateRemainingDays();
    
    return (
        <div className="animate-fade-in-up">
            <h2 className="text-3xl font-bold mb-6 text-black">{t('settings')}</h2>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Subscription Status */}
                {user && user.role !== UserRole.SUPER_ADMIN && (
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 h-fit">
                        <h3 className="text-xl font-bold mb-4 text-slate-800 flex items-center gap-2">
                            <span className="w-1 h-6 bg-indigo-600 rounded-full"></span>
                            {t('subscriptionStatus')}
                        </h3>
                        <div className="space-y-4">
                            <div className="flex justify-between items-center p-3 bg-slate-50 rounded-lg">
                                <span className="text-sm text-slate-500">{t('subscriptionStartDate')}</span>
                                <span className="font-bold text-slate-900 font-mono">{user.subscriptionStartDate ? new Date(user.subscriptionStartDate).toLocaleDateString('ar-EG') : t('notSet')}</span>
                            </div>
                            <div className="flex justify-between items-center p-3 bg-slate-50 rounded-lg">
                                <span className="text-sm text-slate-500">{t('subscriptionEndDate')}</span>
                                <span className="font-bold text-slate-900 font-mono">{user.subscriptionEndDate ? new Date(user.subscriptionEndDate).toLocaleDateString('ar-EG') : t('notSet')}</span>
                            </div>
                            <div className="flex justify-between items-center p-3 bg-slate-50 rounded-lg">
                                <span className="text-sm text-slate-500">{t('remainingDays')}</span>
                                <span className={`font-bold text-lg ${remainingDays !== null && remainingDays < 10 ? 'text-red-500' : 'text-emerald-600'}`}>
                                    {remainingDays !== null && remainingDays > 0 ? `${remainingDays} ${t('days')}` : t('expiredStatus')}
                                </span>
                            </div>
                        </div>
                    </div>
                )}

                {/* Notification Preferences */}
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 h-fit">
                    <h3 className="text-xl font-bold mb-4 text-slate-800 flex items-center gap-2">
                        <span className="w-1 h-6 bg-amber-500 rounded-full"></span>
                        تفضيلات التنبيهات
                    </h3>
                    <div className="space-y-4">
                        <label className="flex items-center justify-between p-4 bg-slate-50 rounded-xl cursor-pointer hover:bg-slate-100 transition-colors">
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-white rounded-full text-indigo-600 shadow-sm">
                                    <BellIcon className="w-5 h-5" />
                                </div>
                                <div>
                                    <p className="font-bold text-slate-900">تنبيه العملاء الجدد</p>
                                    <p className="text-xs text-slate-500">إشعار عند تسجيل عميل جديد في أي مسار</p>
                                </div>
                            </div>
                            <div className="relative">
                                <input type="checkbox" className="sr-only peer" checked={notifyNewLeads} onChange={e => setNotifyNewLeads(e.target.checked)} />
                                <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-indigo-100 rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
                            </div>
                        </label>

                        <label className="flex items-center justify-between p-4 bg-slate-50 rounded-xl cursor-pointer hover:bg-slate-100 transition-colors">
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-white rounded-full text-emerald-600 shadow-sm">
                                    <BellIcon className="w-5 h-5" />
                                </div>
                                <div>
                                    <p className="font-bold text-slate-900">تنبيهات المبيعات والتحويل</p>
                                    <p className="text-xs text-slate-500">إشعار عند حدوث طلب جديد (زيادة معدل التحويل)</p>
                                </div>
                            </div>
                            <div className="relative">
                                <input type="checkbox" className="sr-only peer" checked={notifyConversion} onChange={e => setNotifyConversion(e.target.checked)} />
                                <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-emerald-100 rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
                            </div>
                        </label>
                    </div>
                </div>
            </div>

            {user && user.role === UserRole.SUPER_ADMIN && (
              <>
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 mt-6">
                    <h3 className="text-xl font-bold mb-4 text-slate-800 border-b border-slate-100 pb-2">{t('generalSettingsTitle')}</h3>
                    <div className="space-y-6 mt-6">
                        <div>
                            <label htmlFor="fbAppId" className="block text-sm font-medium text-black">{t('fbAppIdLabel')}</label>
                            <input
                                id="fbAppId"
                                type="text"
                                value={tempSettings.facebookAppId || ''}
                                onChange={e => setTempSettings(s => ({ ...s, facebookAppId: e.target.value }))}
                                placeholder={t('fbAppIdPlaceholder')}
                                className="mt-1 w-full p-2 border border-gray-300 rounded bg-gray-50 text-black"
                            />
                            <p className="mt-1 text-xs text-gray-500">
                                {t('fbAppIdHint')}
                                <a href="https://developers.facebook.com/apps/" target="_blank" rel="noopener noreferrer" className="text-indigo-600 hover:underline font-semibold mr-1">
                                    {t('metaDevPlatform')}
                                </a>.
                            </p>
                        </div>
                    </div>
                </div>
              </>
            )}
            
            <div className="mt-6 flex justify-end">
                <button onClick={handleGeneralSave} disabled={isSavingGeneral} className="px-8 py-3 bg-slate-900 text-white rounded-xl hover:bg-black disabled:bg-gray-400 flex items-center font-bold shadow-lg transition-all hover:-translate-y-0.5">
                    {isSavingGeneral ? <span className="animate-pulse">{t('saving')}</span> : t('saveSettings')}
                </button>
            </div>
        </div>
    );
};

export default Settings;
