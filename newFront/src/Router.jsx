import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';

import HomePage from './pages/HomePage';
import LibraryPage from './pages/LibraryPage';
import GenerationPage from './pages/GenerationPage';
import ImageToolPage from './pages/ImageToolPage';
import VideoToolPage from './pages/VideoToolPage';
import BillingPage from './pages/BillingPage';
import SettingsPage from './pages/SettingsPage';
import ImageEditPage from './pages/ImageEditPage';
import VideoEditPage from './pages/VideoEditPage';
import PaymentSuccessPage from './pages/PaymentSuccessPage';
import PaymentFailurePage from './pages/PaymentFailurePage';
import PaymentPendingPage from './pages/PaymentPendingPage';
import { MainLayout } from './components/layout/MainLayout';
import ProtectedRoute from './components/ProtectedRoute';

import DashboardPage from './pages/DashboardPage';

const AppRouter = () => {
  return (
    <Routes>
      {/* Public Landing Page */}
      <Route path="/" element={<HomePage />} />

      {/* Routes with MainLayout */}
      <Route element={<MainLayout />}>
        {/* Public route - Dashboard is accessible to everyone */}
        <Route path="dashboard" element={<DashboardPage />} />

        {/* Protected routes - require authentication */}
        <Route element={<ProtectedRoute />}>
          <Route path="library" element={<LibraryPage />} />
          <Route path="generate" element={<GenerationPage />} />
          <Route path="tools/image" element={<ImageToolPage />} />
          <Route path="tools/video" element={<VideoToolPage />} />
          <Route path="tools/image-edit" element={<ImageEditPage />} />
          <Route path="tools/video-edit" element={<VideoEditPage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Route>

        {/* Public routes that were previously protected */}
        <Route path="billing" element={<BillingPage />} />
      </Route>

      {/* Payment confirmation routes (no MainLayout - full screen) */}
      <Route path="payment/success" element={<PaymentSuccessPage />} />
      <Route path="payment/failure" element={<PaymentFailurePage />} />
      <Route path="payment/pending" element={<PaymentPendingPage />} />

      {/* Fallback route - redirects to home */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default AppRouter;