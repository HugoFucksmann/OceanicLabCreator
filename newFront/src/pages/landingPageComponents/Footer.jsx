import React from 'react';
import { useTranslation } from 'react-i18next';
import Logo from './Logo';
import { Twitter, Github, Linkedin, Disc } from 'lucide-react'; // Asumiendo lucide para iconos

const Footer = () => {
  const { t } = useTranslation('landing');
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-background-primary border-t border-border pt-20 pb-10 relative overflow-hidden">

      {/* Background Pattern sutil en el footer */}
      <div className="absolute inset-0 bg-dot-black/[0.03] dark:bg-dot-white/[0.03] pointer-events-none" />

      <div className="container mx-auto px-5 relative z-10">

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-10 lg:gap-8 mb-16">

          {/* BRAND COLUMN (Wider) */}
          <div className="lg:col-span-2">
            <div className="mb-6">
              <Logo />
            </div>
            <p className="text-text-secondary text-sm leading-relaxed mb-6 max-w-xs">
              {t('footer.tagline', 'Empowering creators with next-generation AI. Generate images, videos, and assets with professional fidelity.')}
            </p>

            {/* Newsletter Input (Modern) */}
            <form className="relative max-w-xs" onSubmit={(e) => e.preventDefault()}>
              <input
                type="email"
                placeholder="Subscribe to newsletter"
                className="w-full bg-background-secondary border border-border rounded-lg py-2.5 px-4 pr-12 text-sm text-text-primary focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 transition-all placeholder:text-text-tertiary"
              />
              <button type="submit" className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1.5 bg-primary-500 hover:bg-primary-600 text-white rounded-md transition-colors shadow-sm">
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
              </button>
            </form>
          </div>

          {/* LINKS COLUMNS */}
          <div>
            <h4 className="font-bold text-text-primary mb-6 text-sm uppercase tracking-wider">{t('footer.productTitle', 'Product')}</h4>
            <ul className="space-y-3 text-sm">
              <li><a href="/tools/image" className="text-text-secondary hover:text-primary-500 transition-colors">Image Gen</a></li>
              <li><a href="/tools/video" className="text-text-secondary hover:text-primary-500 transition-colors">Video (Veo)</a></li>
              <li><a href="/pricing" className="text-text-secondary hover:text-primary-500 transition-colors">Pricing</a></li>
              <li><a href="/api" className="text-text-secondary hover:text-primary-500 transition-colors">API</a></li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold text-text-primary mb-6 text-sm uppercase tracking-wider">{t('footer.resourcesTitle', 'Resources')}</h4>
            <ul className="space-y-3 text-sm">
              <li><a href="/blog" className="text-text-secondary hover:text-primary-500 transition-colors">Blog</a></li>
              <li><a href="/community" className="text-text-secondary hover:text-primary-500 transition-colors">Community</a></li>
              <li><a href="/help" className="text-text-secondary hover:text-primary-500 transition-colors">Help Center</a></li>
              <li><a href="/status" className="flex items-center gap-2 text-text-secondary hover:text-primary-500 transition-colors group">
                System Status
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500 group-hover:bg-green-400 transition-colors"></span>
                </span>
              </a></li>
            </ul>
          </div>

          <div className="lg:col-span-2">
            <h4 className="font-bold text-text-primary mb-6 text-sm uppercase tracking-wider">{t('footer.socialTitle', 'Follow Us')}</h4>
            <div className="flex gap-3">
              {[
                { Icon: Twitter, href: '#' },
                { Icon: Github, href: '#' },
                { Icon: Disc, href: '#' },
                { Icon: Linkedin, href: '#' }
              ].map(({ Icon, href }, idx) => (
                <a key={idx} href={href} className="w-10 h-10 rounded-lg bg-background-secondary border border-border flex items-center justify-center text-text-secondary hover:border-primary-500 hover:text-primary-500 hover:shadow-lg hover:-translate-y-1 transition-all duration-300">
                  <Icon size={18} />
                </a>
              ))}
            </div>
          </div>
        </div>

        {/* BOTTOM BAR */}
        <div className="pt-8 border-t border-border flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-xs text-text-tertiary">
            © {currentYear} OceanicLab Inc. All rights reserved.
          </p>
          <div className="flex gap-6 text-xs text-text-secondary font-medium">
            <a href="#" className="hover:text-text-primary transition-colors">Privacy Policy</a>
            <a href="#" className="hover:text-text-primary transition-colors">Terms of Service</a>
            <a href="#" className="hover:text-text-primary transition-colors">Cookie Settings</a>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;