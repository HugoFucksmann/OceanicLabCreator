import React from 'react';
import { useTranslation } from 'react-i18next';
import { Check } from 'lucide-react';

const CheckItem = ({ text, dark = false }) => (
  <li className="flex items-start gap-3">
    <div className={`mt-0.5 w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 ${dark ? 'bg-primary-500 text-white' : 'bg-primary-500/10 text-primary-600 dark:text-primary-400'}`}>
      <Check size={12} strokeWidth={3} />
    </div>
    <span className={`text-sm ${dark ? 'text-gray-300' : 'text-text-secondary'}`}>{text}</span>
  </li>
);

const PricingSection = () => {
  const { t } = useTranslation('landing');

  return (
    <section id="pricing" className="relative py-24 bg-background-primary overflow-hidden">

      {/* Background Ambience */}
      <div className="absolute inset-0 bg-dot-black/[0.05] dark:bg-dot-white/[0.05] pointer-events-none" />
      {/* Luz ambiental central para resaltar las cards */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-3xl h-full bg-primary-500/5 blur-[100px] rounded-full pointer-events-none" />

      <div className="container mx-auto px-5 relative z-10">
        <div className="text-center mb-16 max-w-3xl mx-auto">
          <h2 className="text-3xl md:text-5xl font-bold text-text-primary mb-6 font-sans">
            {t('pricing.mainTitle', 'Flexible Access')}
          </h2>
          <p className="text-lg text-text-secondary">
            {t('pricing.mainSubtitle', 'Choose a plan for steady creation or buy credits as you go. No hidden commitments.')}
          </p>
        </div>

        <div className="grid lg:grid-cols-3 gap-8 max-w-6xl mx-auto items-start">

          {/* 1. FREE STARTER */}
          <div className="bg-background-secondary/80 backdrop-blur-sm rounded-2xl p-8 border border-border hover:border-border/80 transition-all duration-300 flex flex-col h-full relative group">
            <div className="mb-6">
              <span className="text-text-secondary font-bold text-xs uppercase tracking-widest border border-border px-2 py-1 rounded-md">Starter</span>
              <div className="mt-4 flex items-baseline gap-1">
                <h3 className="text-4xl font-bold text-text-primary">Free</h3>
              </div>
              <p className="text-sm text-text-tertiary mt-2">For exploring possibilities.</p>
            </div>

            <div className="h-px w-full bg-border/50 my-6" />

            <ul className="space-y-4 mb-8 flex-grow">
              <CheckItem text="50 Daily Credits" />
              <CheckItem text="Standard Speed" />
              <CheckItem text="Public Gallery" />
              <CheckItem text="CC-BY License" />
            </ul>

            <a href="/dashboard" className="w-full btn btn-secondary font-bold">
              {t('pricing.freePlanCard.button', 'Comenzar Gratis')}
            </a>
          </div>

          {/* 2. PRO SUBSCRIPTION (Highlighted) */}
          <div className="relative transform lg:-translate-y-4">
            {/* Glow Effect Behind */}
            <div className="absolute -inset-[1px] bg-gradient-to-b from-primary-400 to-accent-500 rounded-2xl blur opacity-30 dark:opacity-40"></div>

            <div className="relative bg-background-primary rounded-2xl p-8 border border-primary-500/50 shadow-2xl flex flex-col h-full overflow-hidden">
              {/* Badge */}
              <div className="absolute top-0 right-0">
                <div className="bg-primary-500 text-white text-[10px] font-bold px-4 py-1.5 rounded-bl-xl uppercase tracking-wider shadow-lg">
                  Most Popular
                </div>
              </div>

              <div className="mb-6 relative z-10">
                <span className="text-primary-600 dark:text-primary-400 font-bold text-xs uppercase tracking-widest">Pro Subscription</span>
                <div className="mt-4 flex items-baseline gap-1">
                  <h3 className="text-4xl font-bold text-text-primary">$29</h3>
                  <span className="text-text-secondary">/mo</span>
                </div>
                <p className="text-sm text-text-tertiary mt-2">For power users & teams.</p>
              </div>

              <div className="h-px w-full bg-gradient-to-r from-transparent via-border to-transparent my-6" />

              <ul className="space-y-4 mb-8 flex-grow">
                <CheckItem text="3,000 Monthly Credits" />
                <CheckItem text="Fast GPU Mode (Priority)" />
                <CheckItem text="Private Generation" />
                <CheckItem text="Commercial License" />
                <CheckItem text="No Watermark" />
                <CheckItem text="Early Access to Labs" />
              </ul>

              <a href="/billing" className="w-full btn btn-primary font-bold shadow-lg shadow-primary-500/25">
                {t('pricing.payAsYouGoCard.button', 'Comprar Créditos')}
              </a>
            </div>
          </div>

          {/* 3. ON-DEMAND CREDITS (Dark Aesthetic) */}
          <div className="bg-[#0f0f12] text-white rounded-2xl p-8 border border-white/10 shadow-xl flex flex-col h-full relative overflow-hidden group">
            {/* Texture */}
            <div className="absolute inset-0 bg-grid-white/[0.03] pointer-events-none"></div>
            <div className="absolute -right-10 -top-10 w-40 h-40 bg-purple-500/20 rounded-full blur-[50px]"></div>

            <div className="relative z-10 mb-6">
              <div className="flex items-center gap-2 mb-4">
                <span className="p-1.5 rounded-md bg-white/10 border border-white/5">
                  <svg className="w-4 h-4 text-purple-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                </span>
                <span className="text-purple-400 font-bold text-xs uppercase tracking-widest">Pay as you go</span>
              </div>
              <h3 className="text-4xl font-bold text-white">Credits</h3>
              <p className="text-sm text-gray-400 mt-2">No monthly commitment. Never expire.</p>
            </div>

            <div className="relative z-10 bg-white/5 rounded-xl p-5 mb-8 border border-white/10 backdrop-blur-sm">
              <div className="flex flex-col gap-3">
                <div className="flex items-center gap-2 text-sm text-gray-300">
                  <Check size={14} className="text-purple-400" />
                  <span>Access to all models</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-300">
                  <Check size={14} className="text-purple-400" />
                  <span>Credits never expire</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-300">
                  <Check size={14} className="text-purple-400" />
                  <span>Volume discounts</span>
                </div>
              </div>
            </div>

            <div className="mt-auto relative z-10">
              <a href="/billing" className="w-full block py-3 px-4 text-center rounded-lg font-bold bg-white text-black hover:bg-gray-200 transition-colors">
                {t('pricing.payAsYouGoCard.button', 'Comprar Créditos')}
              </a>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
};

export default PricingSection;