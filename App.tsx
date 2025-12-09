
import React, { useState, useEffect, Suspense } from 'react';
import { HashRouter, Routes, Route, Navigate, Link } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from './lib/queryClient';
import { AuthProvider, useAuth } from './components/Auth';
import { LanguageProvider, useLanguage } from './i18n/LanguageContext';
import { NotificationProvider } from './contexts/NotificationContext';
import { ConfirmationModalProvider } from './contexts/ConfirmationModalContext';
import { NotificationContainer } from './components/Notification';
import { SmartFunnelLogo } from './components/Icons';

// Lazy Load Components with named exports handled via default import for Suspense
const Login = React.lazy(() => import('./components/Login'));
const Dashboard = React.lazy(() => import('./components/Dashboard').then(module => ({ default: module.Dashboard })));
const FunnelView = React.lazy(() => import('./components/FunnelView'));
const PublicProfilePage = React.lazy(() => import('./components/PublicProfilePage'));
const PrivacyPolicy = React.lazy(() => import('./components/PrivacyPolicy'));
const HomePage = React.lazy(() => import('./components/HomePage'));
const SalesFunnelView = React.lazy(() => import('./components/SalesFunnelView'));
const OfferView = React.lazy(() => import('./components/OfferView')); 

// Loading Fallback - Optimized to be lightweight
const PageLoader = () => (
    <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
    </div>
);

// 404 Component
const NotFound = () => (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50 text-center px-4">
        <SmartFunnelLogo className="h-20 w-20 text-indigo-200 mb-6" />
        <h1 className="text-4xl font-bold text-gray-900 mb-2">404</h1>
        <h2 className="text-xl font-semibold text-gray-700 mb-4">الصفحة غير موجودة</h2>
        <Link to="/" className="bg-indigo-600 text-white px-6 py-3 rounded-xl font-bold hover:bg-indigo-700 transition shadow-lg">
            العودة للصفحة الرئيسية
        </Link>
    </div>
);

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const auth = useAuth();
    
    // Auth loading state is usually very fast now due to optimized AuthProvider
    if (auth.loading) {
        return <PageLoader />;
    }
    return auth.user ? <>{children}</> : <Navigate to="/login" />;
};

const AppRoutes: React.FC = () => {
    return (
        <Suspense fallback={<PageLoader />}>
            <Routes>
                {/* 1. Static Routes */}
                <Route path="/" element={<HomePage />} />
                <Route path="/login" element={<Login />} />
                <Route path="/privacy-policy" element={<PrivacyPolicy />} />
                <Route 
                    path="/dashboard" 
                    element={
                        <ProtectedRoute>
                            <Dashboard />
                        </ProtectedRoute>
                    } 
                />

                {/* 2. Prefixed Routes (Separation of Concerns) */}
                <Route path="/t/:username/:funnelSlug" element={<FunnelView />} />
                <Route path="/t/:username/:funnelSlug/*" element={<FunnelView />} />
                <Route path="/s/:username/:funnelSlug" element={<SalesFunnelView />} />
                <Route path="/s/:username/:funnelSlug/*" element={<SalesFunnelView />} />
                <Route path="/o/:username/:slug" element={<OfferView />} />
                <Route path="/o/:username/:slug/*" element={<OfferView />} />
                <Route path="/p/:username" element={<PublicProfilePage />} />

                {/* Legacy / Fallback Routes */}
                <Route path="/offers/:username/:slug" element={<Navigate to="/o/:username/:slug" replace />} />
                <Route path="/:username/:funnelSlug" element={<FunnelView />} />
                <Route path="/:username" element={<PublicProfilePage />} />

                <Route path="*" element={<NotFound />} />
            </Routes>
        </Suspense>
    );
};

function App() {
    return (
        <QueryClientProvider client={queryClient}>
            <NotificationProvider>
                <LanguageProvider>
                    <ConfirmationModalProvider>
                        <AuthProvider>
                            <HashRouter>
                                <AppRoutes />
                            </HashRouter>
                            <NotificationContainer />
                        </AuthProvider>
                    </ConfirmationModalProvider>
                </LanguageProvider>
            </NotificationProvider>
        </QueryClientProvider>
    );
}

export default App;
