import React, { useState, useEffect } from 'react';
import { Palette, Languages } from 'lucide-react';

/**
 * Sección de preferencias en Settings.
 * Permite cambiar tema y lenguaje.
 */
export const PreferencesSection = () => {
    const [theme, setTheme] = useState('system');
    const [language, setLanguage] = useState('es');

    // Cargar preferencias desde localStorage al montar
    useEffect(() => {
        const savedTheme = localStorage.getItem('theme') || 'system';
        const savedLanguage = localStorage.getItem('language') || 'es';
        setTheme(savedTheme);
        setLanguage(savedLanguage);

        // Aplicar tema
        applyTheme(savedTheme);
    }, []);

    const applyTheme = (newTheme) => {
        const root = window.document.documentElement;

        if (newTheme === 'dark') {
            root.classList.add('dark');
        } else if (newTheme === 'light') {
            root.classList.remove('dark');
        } else {
            // System
            const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
            if (prefersDark) {
                root.classList.add('dark');
            } else {
                root.classList.remove('dark');
            }
        }
    };

    const handleThemeChange = (newTheme) => {
        setTheme(newTheme);
        localStorage.setItem('theme', newTheme);
        applyTheme(newTheme);
    };

    const handleLanguageChange = (newLanguage) => {
        setLanguage(newLanguage);
        localStorage.setItem('language', newLanguage);
        // TODO: Implementar cambio de idioma cuando tengamos i18n
    };

    return (
        <div className="bg-white dark:bg-neutral-900/50 rounded-md shadow-md p-6 border border-neutral-200 dark:border-neutral-800">
            <h2 className="text-xl font-semibold mb-6 text-neutral-800 dark:text-neutral-200 flex items-center">
                <Palette className="mr-3 text-primary-500" />
                Preferencias
            </h2>

            <div className="space-y-4">
                {/* Language */}
                <div>
                    <label
                        htmlFor="language-select"
                        className="block text-neutral-700 dark:text-neutral-300 font-medium mb-2 flex items-center"
                    >
                        <Languages className="mr-2" size={18} />
                        Idioma
                    </label>
                    <select
                        id="language-select"
                        value={language}
                        onChange={(e) => handleLanguageChange(e.target.value)}
                        className="w-full p-2 border border-neutral-300 dark:border-neutral-700 rounded-md bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    >
                        <option value="es">Español</option>
                        <option value="en">English</option>
                    </select>
                </div>

                {/* Theme */}
                <div>
                    <label
                        htmlFor="theme-select"
                        className="block text-neutral-700 dark:text-neutral-300 font-medium mb-2 flex items-center"
                    >
                        <Palette className="mr-2" size={18} />
                        Tema
                    </label>
                    <select
                        id="theme-select"
                        value={theme}
                        onChange={(e) => handleThemeChange(e.target.value)}
                        className="w-full p-2 border border-neutral-300 dark:border-neutral-700 rounded-md bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    >
                        <option value="light">Claro</option>
                        <option value="dark">Oscuro</option>
                        <option value="system">Sistema</option>
                    </select>
                </div>
            </div>
        </div>
    );
};
