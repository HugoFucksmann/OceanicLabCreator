import React, { useState, useEffect } from 'react';
import { useUIStore } from '../store/useUIStore';
import { useAuth } from '../hooks/useAuth';
import { useTranslation } from 'react-i18next';
import { Mail, Lock, Loader2, AlertCircle, X } from 'lucide-react';
import { supabase } from '../lib/supabase';

const GoogleIcon = () => (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
    <path d="M19.6 10.227c0-.709-.064-1.39-.182-2.045H10v3.868h5.382a4.6 4.6 0 01-1.996 3.018v2.51h3.232c1.891-1.742 2.982-4.305 2.982-7.35z" fill="#4285F4" />
    <path d="M10 20c2.7 0 4.964-.895 6.618-2.423l-3.232-2.509c-.895.6-2.04.955-3.386.955-2.605 0-4.81-1.76-5.595-4.123H1.064v2.59A9.996 9.996 0 0010 20z" fill="#34A853" />
    <path d="M4.405 11.9c-.2-.6-.314-1.24-.314-1.9 0-.66.114-1.3.314-1.9V5.51H1.064A9.996 9.996 0 000 10c0 1.614.386 3.14 1.064 4.49l3.34-2.59z" fill="#FBBC05" />
    <path d="M10 3.977c1.468 0 2.786.505 3.823 1.496l2.868-2.868C14.959.99 12.695 0 10 0 6.09 0 2.71 2.24 1.064 5.51l3.34 2.59C5.19 5.736 7.395 3.977 10 3.977z" fill="#EA4335" />
  </svg>
);

const LoginModal = () => {
  const { t } = useTranslation('auth');
  const { isLoginModalOpen, closeLoginModal } = useUIStore();
  const { login, signup, loading, error, isAuthenticated } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [mode, setMode] = useState('login'); // 'login' or 'register'
  const [isProcessing, setIsProcessing] = useState(false);
  const [localError, setLocalError] = useState(null);

  // Close modal when authentication completes
  useEffect(() => {
    if (isProcessing && isAuthenticated) {
      console.log('[LoginModal] Authentication complete, closing modal');
      setIsProcessing(false);
      closeLoginModal();
      // Reset form
      setEmail('');
      setPassword('');
      setConfirmPassword('');
      setLocalError(null);
    }
  }, [isAuthenticated, isProcessing, closeLoginModal]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalError(null);

    // Validation for register mode
    if (mode === 'register') {
      if (password !== confirmPassword) {
        setLocalError('Las contraseñas no coinciden');
        return;
      }
      if (password.length < 8) {
        setLocalError('La contraseña debe tener al menos 8 caracteres');
        return;
      }
    }

    setIsProcessing(true);
    const action = mode === 'register' ? signup : login;

    try {
      await action({ email, password });
      console.log('[LoginModal] Auth action completed, waiting for auth state...');
    } catch (err) {
      console.error('[LoginModal] Auth error:', err);
      setLocalError(err.message || 'Error en la autenticación');
      setIsProcessing(false);
    }
  };

  const handleGoogleAuth = async () => {
    setIsProcessing(true);
    setLocalError(null);

    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin + '/dashboard',
        },
      });

      if (error) {
        setLocalError(error.message);
        setIsProcessing(false);
      } else {
        // Modal will close when auth state changes
        console.log('[LoginModal] Google auth initiated');
      }
    } catch (err) {
      setLocalError(err.message || 'Error con Google Auth');
      setIsProcessing(false);
    }
  };

  const handleClose = () => {
    closeLoginModal();
    // Reset form after a short delay
    setTimeout(() => {
      setEmail('');
      setPassword('');
      setConfirmPassword('');
      setLocalError(null);
      setMode('login');
    }, 300);
  };

  if (!isLoginModalOpen) {
    return null;
  }

  const displayError = localError || error?.message;

  return (
    <div
      onClick={handleClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in duration-200"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-neutral-900 rounded-xl shadow-2xl border border-neutral-800 w-full max-w-md animate-in zoom-in-95 duration-200"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-neutral-800">
          <h3 className="text-lg font-bold text-white">
            {mode === 'register' ? 'Crear Cuenta' : 'Iniciar Sesión'}
          </h3>
          <button
            onClick={handleClose}
            className="text-neutral-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {/* Title and subtitle */}
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold text-white mb-2">
              {mode === 'register' ? '¡Únete ahora!' : '¡Bienvenido!'}
            </h2>
            <p className="text-slate-400 text-sm">
              {mode === 'register'
                ? 'Crea tu cuenta para comenzar'
                : 'Inicia sesión para continuar'}
            </p>
          </div>

          {/* Mode Toggle */}
          <div className="relative flex gap-2 p-1 bg-neutral-950/50 rounded-lg mb-6">
            <div
              className={`absolute top-1 bottom-1 bg-gradient-to-r from-cyan-500 to-cyan-600 rounded-md transition-all duration-300 ${mode === 'login' ? 'left-1 right-1/2 mr-1' : 'left-1/2 right-1 ml-1'
                }`}
            />
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setLocalError(null);
              }}
              className={`relative z-10 flex-1 py-2.5 text-sm font-semibold transition-colors rounded-md ${mode === 'login'
                ? 'text-white'
                : 'text-slate-400 hover:text-slate-300'
                }`}
            >
              Iniciar Sesión
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setLocalError(null);
              }}
              className={`relative z-10 flex-1 py-2.5 text-sm font-semibold transition-colors rounded-md ${mode === 'register'
                ? 'text-white'
                : 'text-slate-400 hover:text-slate-300'
                }`}
            >
              Registrarse
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Error Message */}
            {displayError && (
              <div className="flex items-start gap-3 p-4 text-sm text-red-300 border border-red-500/30 rounded-lg bg-red-500/10">
                <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                <span>{displayError}</span>
              </div>
            )}

            {/* Email Field */}
            <div>
              <label
                htmlFor="email"
                className="block text-sm font-medium text-slate-300 mb-2"
              >
                Correo Electrónico
              </label>
              <div className="relative">
                <Mail
                  className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500"
                  aria-hidden="true"
                />
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tu@email.com"
                  className="w-full pl-11 pr-4 py-3 bg-neutral-950 border border-neutral-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent transition-all"
                />
              </div>
            </div>

            {/* Password Field */}
            <div>
              <label
                htmlFor="password"
                className="block text-sm font-medium text-slate-300 mb-2"
              >
                Contraseña
              </label>
              <div className="relative">
                <Lock
                  className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500"
                  aria-hidden="true"
                />
                <input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-11 pr-4 py-3 bg-neutral-950 border border-neutral-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent transition-all"
                />
              </div>
            </div>

            {/* Confirm Password Field (only in register mode) */}
            {mode === 'register' && (
              <div className="animate-in slide-in-from-top-2 duration-200">
                <label
                  htmlFor="confirmPassword"
                  className="block text-sm font-medium text-slate-300 mb-2"
                >
                  Confirmar Contraseña
                </label>
                <div className="relative">
                  <Lock
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500"
                    aria-hidden="true"
                  />
                  <input
                    id="confirmPassword"
                    name="confirmPassword"
                    type="password"
                    autoComplete="new-password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-11 pr-4 py-3 bg-neutral-950 border border-neutral-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent transition-all"
                  />
                </div>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading || isProcessing}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-gradient-to-r from-cyan-500 to-cyan-600 hover:from-cyan-600 hover:to-cyan-700 text-white font-semibold rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-cyan-500/20"
            >
              {(loading || isProcessing) && <Loader2 className="w-5 h-5 animate-spin" />}
              {(loading || isProcessing)
                ? 'Procesando...'
                : mode === 'register'
                  ? 'Crear Cuenta'
                  : 'Iniciar Sesión'}
            </button>
          </form>

          {/* Divider */}
          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center" aria-hidden="true">
              <div className="w-full border-t border-neutral-700" />
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-3 bg-neutral-900 text-slate-400">
                o continúa con
              </span>
            </div>
          </div>

          {/* Google Auth Button */}
          <button
            type="button"
            onClick={handleGoogleAuth}
            disabled={loading || isProcessing}
            className="w-full flex items-center justify-center gap-3 py-3 px-4 bg-white hover:bg-gray-50 text-gray-800 font-semibold rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed border border-neutral-600"
          >
            <GoogleIcon />
            <span className="text-base font-semibold">
              Continuar con Google
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default LoginModal;
