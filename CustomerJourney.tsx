import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { useAuth, useDb } from './Auth';
import { Lead } from '../types';
import { JourneyIcon, SearchIcon, ClockIcon, CheckCircleIcon } from './Icons';
import { useLanguage } from '../i18n/LanguageContext';
import { supabase } from '../services/supabaseClient';
import { LeadJourneyModal } from './LeadManagement';

const CustomerJourney: React.FC = () => {
    const { user } = useAuth();
    const { funnels } = useDb();
    const { t } = useLanguage();
    
    const [leads, setLeads] = useState<Lead[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState<'all' | 'completed' | 'in_progress'>('all');
    const [selectedLead, setSelectedLead] = useState<Lead | null>(null);

    const myFunnels = useMemo(() => {
        if (user?.role === 'SUPER_ADMIN') return funnels;
        return funnels.filter(f => f.ownerId === user?.id);
    }, [user, funnels]);

    const fetchLeads = useCallback(async () => {
        setIsLoading(true);
        try {
            let query = supabase.from('leads').select('*').order('last_active', { ascending: false }).limit(50);

            if (user?.role !== 'SUPER_ADMIN') {
                const myFunnelIds = myFunnels.map(f => f.id);
                if(myFunnelIds.length > 0) {
                    query = query.in('funnel_id', myFunnelIds);
                } else {
                    setLeads([]);
                    setIsLoading(false);
                    return;
                }
            }

            if (searchQuery) {
                query = query.or(`name.ilike.%${searchQuery}%,phone.ilike.%${searchQuery}%`);
            }

            const { data, error } = await query;
            if (error) throw error;

            let mappedData: Lead[] = (data || []).map((l: any) => ({
                id: l.id,
                funnelId: l.funnel_id,
                name: l.name,
                country: l.country,
                phone: l.phone,
                progress: l.progress,
                createdAt: l.created_at,
                lastActive: l.last_active
            }));

            if (statusFilter !== 'all') {
                mappedData = mappedData.filter(l => 
                    statusFilter === 'completed' ? l.progress.completed : !l.progress.completed
                );
            }

            setLeads(mappedData);
        } catch (error) {
            console.error("Error fetching customer journey leads:", error);
        } finally {
            setIsLoading(false);
        }
    }, [searchQuery, statusFilter, myFunnels, user]);

    useEffect(() => {
        fetchLeads();
    }, [fetchLeads]);

    const getFunnelName = (funnelId: string) => funnels.find(f => f.id === funnelId)?.name || t('notSet');

    return (
        <div className="space-y-6 animate-fade-in-up">
            <div className="flex justify-between items-center">
                <h2 className="text-3xl font-bold text-black">{t('customerJourneyTitle')}</h2>
            </div>

            {/* Filters */}
            <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 flex flex-col md:flex-row gap-4">
                <div className="flex-1 relative">
                    <input 
                        type="text" 
                        placeholder={t('searchByNamePhone')} 
                        value={searchQuery} 
                        onChange={e => setSearchQuery(e.target.value)} 
                        className="w-full p-2 pl-10 border border-gray-300 rounded-lg bg-gray-50 focus:bg-white transition-colors text-black"
                    />
                    <SearchIcon className="absolute left-3 top-2.5 h-5 w-5 text-gray-400" />
                </div>
                <select 
                    value={statusFilter} 
                    onChange={e => setStatusFilter(e.target.value as any)} 
                    className="p-2 border border-gray-300 rounded-lg bg-white text-black min-w-[200px]"
                >
                    <option value="all">{t('filterStatusAll')}</option>
                    <option value="completed">{t('filterStatusCompleted')}</option>
                    <option value="in_progress">{t('filterStatusInProgress')}</option>
                </select>
            </div>

            {/* Leads List */}
            <div className="grid grid-cols-1 gap-4">
                {isLoading ? (
                    <div className="text-center p-10 text-gray-500">{t('loading')}</div>
                ) : leads.length === 0 ? (
                    <div className="text-center p-10 bg-white rounded-lg border border-dashed border-gray-300 text-gray-500">
                        <JourneyIcon className="h-12 w-12 mx-auto mb-2 text-gray-300"/>
                        {t('noDataFound')}
                    </div>
                ) : (
                    leads.map(lead => (
                        <div key={lead.id} className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-all flex flex-col md:flex-row justify-between items-center gap-4 group">
                            <div className="flex items-center gap-4 w-full md:w-auto">
                                <div className={`w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-lg shrink-0 ${lead.progress.completed ? 'bg-gradient-to-br from-green-400 to-green-600' : 'bg-gradient-to-br from-indigo-400 to-indigo-600'}`}>
                                    {lead.name.charAt(0).toUpperCase()}
                                </div>
                                <div>
                                    <h3 className="font-bold text-gray-900">{lead.name}</h3>
                                    <p className="text-sm text-gray-500 font-mono">{lead.phone}</p>
                                </div>
                            </div>

                            <div className="flex flex-wrap gap-6 items-center justify-center w-full md:w-auto">
                                <div className="text-center">
                                    <p className="text-xs text-gray-400 uppercase font-bold mb-1">{t('funnelTableName')}</p>
                                    <p className="text-sm font-medium text-gray-700">{getFunnelName(lead.funnelId)}</p>
                                </div>
                                <div className="text-center">
                                    <p className="text-xs text-gray-400 uppercase font-bold mb-1">{t('status')}</p>
                                    {lead.progress.completed ? 
                                        <span className="inline-flex items-center gap-1 text-xs font-bold text-green-600 bg-green-50 px-2 py-1 rounded-full">
                                            <CheckCircleIcon className="w-3 h-3"/> {t('progressCompleted')}
                                        </span> :
                                        <span className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 bg-indigo-50 px-2 py-1 rounded-full">
                                            <ClockIcon className="w-3 h-3"/> {t('leadsProgressStep', {step: ((lead.progress.currentStep || 0) + 1).toString()})}
                                        </span>
                                    }
                                </div>
                                <div className="text-center">
                                    <p className="text-xs text-gray-400 uppercase font-bold mb-1">{t('excelHeaderLastActive')}</p>
                                    <p className="text-sm text-gray-600">{lead.lastActive ? new Date(lead.lastActive).toLocaleDateString() : '-'}</p>
                                </div>
                            </div>

                            <button 
                                onClick={() => setSelectedLead(lead)} 
                                className="w-full md:w-auto px-6 py-2.5 bg-indigo-50 text-indigo-700 font-bold rounded-lg hover:bg-indigo-100 transition-colors flex items-center justify-center gap-2 group-hover:bg-indigo-600 group-hover:text-white"
                            >
                                <JourneyIcon className="w-5 h-5"/>
                                {t('showDetails')}
                            </button>
                        </div>
                    ))
                )}
            </div>

            {selectedLead && (
                <LeadJourneyModal 
                    lead={selectedLead} 
                    funnel={funnels.find(f => f.id === selectedLead.funnelId)}
                    onClose={() => setSelectedLead(null)}
                />
            )}
        </div>
    );
};

export default CustomerJourney;