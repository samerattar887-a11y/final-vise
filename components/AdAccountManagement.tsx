
import React, { useState, useEffect } from 'react';
import { useAuth, useDb } from './Auth';
import { useAdAccounts } from '../hooks/useSupabase';
import { AdAccount, AdCampaign } from '../types';
import { EditIcon, TrashIcon, PlusIcon, CloseIcon } from './Icons';
import { useLanguage } from '../i18n/LanguageContext';
import { useNotification } from '../contexts/NotificationContext';
import { useConfirmationModal } from '../contexts/ConfirmationModalContext';

const CampaignAnalytics: React.FC<{ account: AdAccount, onEdit: () => void }> = ({ account, onEdit }) => {
    const { t } = useLanguage();
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        // In a real scenario, you would fetch data here.
        // For now, we just simulate the end of a loading state.
        const timer = setTimeout(() => setIsLoading(false), 1000);
        return () => clearTimeout(timer);
    }, [account]);

    const StatCard: React.FC<{ title: string; value: string; }> = ({ title, value }) => (
        <div className="bg-gray-50 p-4 rounded-lg text-center border border-gray-200">
            <p className="text-sm text-gray-500 mb-1">{title}</p>
            <p className="text-xl font-bold text-gray-900">{value}</p>
        </div>
    );

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-center gap-4 pb-4 border-b border-gray-100">
                <div>
                    <h3 className="text-lg font-bold text-gray-900">{account.name}</h3>
                    <p className="text-xs text-gray-500 font-mono mt-1">{account.facebookPixelId}</p>
                </div>
                <button onClick={onEdit} className="flex items-center justify-center gap-2 px-3 py-1.5 border border-gray-300 rounded-lg text-xs font-medium hover:bg-gray-50 text-gray-700 transition-colors">
                    <EditIcon className="w-4 h-4" /> {t('edit')}
                </button>
            </div>

            <div className="grid grid-cols-2 gap-4">
                <StatCard title={t('totalAdSpend')} value={`--`} />
                <StatCard title={t('totalAdResults')} value={`--`} />
            </div>
            
            <div className="overflow-x-auto bg-gray-50 rounded-lg border border-gray-200">
                 <table className="w-full text-right text-sm">
                    <thead className="bg-gray-100 text-gray-600 border-b border-gray-200">
                        <tr>
                           <th className="p-3 font-semibold">{t('campaignName')}</th>
                           <th className="p-3 font-semibold">{t('status')}</th>
                           <th className="p-3 font-semibold">{t('campaignReach')}</th>
                           <th className="p-3 font-semibold">{t('campaignSpend')}</th>
                           <th className="p-3 font-semibold">{t('campaignResults')}</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                        {isLoading ? (
                            <tr><td colSpan={5} className="p-6 text-center text-gray-500">{t('loadingCampaigns')}</td></tr>
                        ) : (
                            <tr><td colSpan={5} className="p-6 text-center text-gray-500">{t('noCampaignsToDisplay')}</td></tr>
                        )}
                    </tbody>
                 </table>
            </div>
        </div>
    );
};

const AdAccountForm: React.FC<{ 
    account: AdAccount | null;
    onSave: (data: Partial<AdAccount>) => void;
    onCancel: () => void;
    onDelete?: () => void;
}> = ({ account, onSave, onCancel, onDelete }) => {
    const { t } = useLanguage();
    const { showNotification } = useNotification();
    const [name, setName] = useState(account?.name || '');
    const [pixelId, setPixelId] = useState(account?.facebookPixelId || '');
    const [adAccountId, setAdAccountId] = useState(account?.facebookAdAccountId || '');
    const [accessToken, setAccessToken] = useState(account?.accessToken || '');

    const handleSaveClick = () => {
        if (!name.trim() || !pixelId.trim()) {
            showNotification(t('errorAdAccountFields'), 'error');
            return;
        }
        onSave({ name, facebookPixelId: pixelId, facebookAdAccountId: adAccountId, accessToken });
    };

    const inputClasses = "w-full mt-1 p-2.5 border border-gray-300 rounded-lg bg-white text-gray-900 shadow-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all";
    const labelClasses = "block text-sm font-medium text-gray-700 mb-1";

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl text-gray-900 flex flex-col max-h-[90vh]">
                <header className="p-5 border-b border-gray-100 flex justify-between items-center bg-white rounded-t-2xl">
                    <h3 className="text-xl font-bold">{account ? t('editAdAccount') : t('addAdAccount')}</h3>
                    <button onClick={onCancel} className="p-2 hover:bg-gray-100 rounded-full transition-colors"><CloseIcon className="w-6 h-6 text-gray-500" /></button>
                </header>
                <main className="p-6 space-y-6 overflow-y-auto">
                    <div>
                        <label className={labelClasses}>{t('accountNameLabel')}</label>
                        <input type="text" value={name} onChange={e => setName(e.target.value)} className={inputClasses} />
                    </div>
                    <div>
                        <label className={labelClasses}>{t('pixelIdLabel')}</label>
                        <input type="text" value={pixelId} onChange={e => setPixelId(e.target.value)} className={inputClasses} />
                        <p className="text-xs text-gray-500 mt-1.5">{t('pixelIdHint')}</p>
                    </div>
                    <div className="pt-6 border-t border-gray-100">
                        <h4 className="font-bold text-gray-900 mb-2">{t('campaignAnalyticsOptional')}</h4>
                        <p className="text-xs text-gray-500 mb-4">{t('campaignAnalyticsHint')} <a href="https://business.facebook.com/" target="_blank" rel="noopener noreferrer" className="text-indigo-600 hover:underline font-medium">{t('fbBusinessManager')}</a>.</p>
                        <div className="space-y-4">
                             <div>
                                <label className={labelClasses}>{t('adAccountIdLabel')}</label>
                                <input type="text" value={adAccountId} onChange={e => setAdAccountId(e.target.value)} className={inputClasses} placeholder={t('adAccountIdPlaceholder')} />
                            </div>
                            <div>
                                <label className={labelClasses}>{t('accessTokenLabel')}</label>
                                <input type="password" value={accessToken} onChange={e => setAccessToken(e.target.value)} className={inputClasses} />
                            </div>
                        </div>
                    </div>
                </main>
                <footer className="p-5 border-t border-gray-100 bg-gray-50 rounded-b-2xl flex-between items-center justify-between">
                    {account && onDelete ? (
                        <button onClick={onDelete} className="px-4 py-2 text-red-600 bg-red-50 hover:bg-red-100 rounded-lg text-sm font-medium transition-colors flex items-center gap-2">
                            <TrashIcon className="w-4 h-4" /> {t('delete')}
                        </button>
                    ) : <div></div>}
                    <div className="flex gap-3">
                        <button onClick={onCancel} className="px-5 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium transition-colors">{t('cancel')}</button>
                        <button onClick={handleSaveClick} className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 shadow-md font-medium transition-colors">{t('save')}</button>
                    </div>
                </footer>
            </div>
        </div>
    );
};

const AdAccountManagement: React.FC = () => {
    const { saveDoc, deleteDoc } = useDb();
    const { data: adAccounts = [], isLoading: loading } = useAdAccounts();
    const { user } = useAuth();
    const { t } = useLanguage();
    const { showNotification } = useNotification();
    const { showConfirmation } = useConfirmationModal();
    
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingAccount, setEditingAccount] = useState<AdAccount | null>(null);

    const myAccounts = adAccounts.filter(acc => acc.ownerId === user?.id);

    const handleCreate = () => {
        setEditingAccount(null);
        setIsFormOpen(true);
    };

    const handleEdit = (account: AdAccount) => {
        setEditingAccount(account);
        setIsFormOpen(true);
    };

    const handleSave = async (data: Partial<AdAccount>) => {
        if (!user) return;
        showConfirmation(t('confirmSave'), async () => {
            try {
                // Omit ID for new records to let DB generate UUID
                const payload: any = {
                    ownerId: user.id,
                    ...data
                };
                
                if (editingAccount) {
                    payload.id = editingAccount.id;
                }

                await saveDoc('adAccounts', payload);
                showNotification(t('saveSuccess'), 'success');
                setIsFormOpen(false);
                
                // Refresh
                setTimeout(() => {
                    window.location.reload();
                }, 1000);

            } catch (e: any) {
                showNotification(t('saveFailed', { error: e.message }), 'error');
            }
        });
    };

    const handleDelete = async () => {
        if (!editingAccount) return;
        showConfirmation(t('confirmAdAccountDelete'), async () => {
            try {
                await deleteDoc('adAccounts', editingAccount.id);
                showNotification(t('removeSuccess'), 'success');
                setIsFormOpen(false);
                setTimeout(() => {
                    window.location.reload();
                }, 1000);
            } catch (e: any) {
                showNotification(t('removeFailed', { error: e.message }), 'error');
            }
        });
    };

    if (loading) return <div className="p-10 text-center text-gray-500">{t('loading')}</div>;

    return (
        <div className="space-y-8 max-w-5xl mx-auto">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h2 className="text-3xl font-bold text-gray-900">{t('adAccounts')}</h2>
                    <p className="text-gray-500 mt-1">{t('adAccountSetupPrompt')}</p>
                </div>
                <button onClick={handleCreate} className="flex items-center justify-center gap-2 bg-gray-900 text-white px-5 py-2.5 rounded-xl hover:bg-black shadow-lg transition-transform hover:-translate-y-0.5">
                    <PlusIcon className="w-5 h-5" /> {t('addAdAccount')}
                </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {myAccounts.map(account => (
                    <div key={account.id} className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200 hover:shadow-md transition-shadow">
                        <CampaignAnalytics account={account} onEdit={() => handleEdit(account)} />
                    </div>
                ))}
                
                {myAccounts.length === 0 && (
                    <div className="col-span-full py-16 bg-gray-50 rounded-2xl border-2 border-dashed border-gray-300 text-center flex flex-col items-center justify-center">
                        <div className="w-16 h-16 bg-white rounded-full shadow-sm flex items-center justify-center mb-4 text-gray-400">
                            <PlusIcon className="w-8 h-8" />
                        </div>
                        <h3 className="text-lg font-bold text-gray-900">{t('noDataFound')}</h3>
                        <p className="text-gray-500 max-w-xs mt-2 mb-6">Henüz bir reklam hesabı eklemediniz. Sonuçları izlemeye başlamak için yeni bir hesap ekleyin.</p>
                        <button onClick={handleCreate} className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors font-medium">
                            {t('addAdAccount')}
                        </button>
                    </div>
                )}
            </div>

            {isFormOpen && (
                <AdAccountForm 
                    account={editingAccount} 
                    onSave={handleSave} 
                    onCancel={() => setIsFormOpen(false)}
                    onDelete={editingAccount ? handleDelete : undefined}
                />
            )}
        </div>
    );
};

export default AdAccountManagement;
