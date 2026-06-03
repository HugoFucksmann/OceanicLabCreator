import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronDown, MessageCircle } from 'lucide-react';

const FAQItem = ({ question, answer, isOpen, onClick }) => {
  return (
    <div className={`border-b border-border transition-colors duration-300 ${isOpen ? 'bg-background-secondary/50' : 'bg-transparent'}`}>
      <button
        onClick={onClick}
        className="w-full flex justify-between items-center py-6 px-4 md:px-6 text-left focus:outline-none group"
      >
        <span className={`text-base md:text-lg font-bold transition-colors duration-300 ${isOpen ? 'text-primary-600 dark:text-primary-400' : 'text-text-primary group-hover:text-primary-500'}`}>
          {question}
        </span>
        <div className={`relative flex items-center justify-center w-8 h-8 rounded-full border transition-all duration-300 ${isOpen ? 'border-primary-500 bg-primary-500/10 rotate-180' : 'border-border group-hover:border-primary-500'}`}>
          <ChevronDown
            size={16}
            className={`transition-colors ${isOpen ? 'text-primary-500' : 'text-text-secondary'}`}
          />
        </div>
      </button>
      <div
        className={`grid transition-all duration-300 ease-in-out ${isOpen ? 'grid-rows-[1fr] opacity-100 pb-6' : 'grid-rows-[0fr] opacity-0'
          }`}
      >
        <div className="overflow-hidden px-4 md:px-6">
          <p className="text-text-secondary leading-relaxed max-w-2xl">
            {answer}
          </p>
        </div>
      </div>
    </div>
  );
};

const FAQSection = () => {
  const { t } = useTranslation('landing');
  const [openIndex, setOpenIndex] = useState(0);

  const faqItems = [
    { question: t('faq.question1', 'Can I use generated images commercially?'), answer: t('faq.answer1', 'Yes. All images and videos generated under the Pro Plan or via Credit Packs come with a full commercial license for you to use in any project, including advertising and resale.') },
    { question: t('faq.question2', 'How does the credit system work?'), answer: t('faq.answer2', '1 Credit = 1 Standard Image. High-fidelity Video generation consumes more credits depending on duration and resolution (approx 10-20 credits per video). Credits purchased via "On-Demand" never expire.') },
    { question: t('faq.question3', 'Is there an API available?'), answer: t('faq.answer3', 'Yes, we offer a robust API for developers wanting to integrate Gemini Nano and Veo capabilities into their own apps. Check our documentation for endpoints and pricing.') },
    { question: t('faq.question4', 'What happens if I cancel my subscription?'), answer: t('faq.answer4', 'You keep access until the end of your billing cycle. Any unused credits from monthly subscriptions roll over for 30 days. Your private gallery remains accessible.') },
  ];

  return (
    <section className="py-24 bg-background-secondary relative border-t border-border">
      <div className="container mx-auto px-5 relative z-10 max-w-3xl">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold text-text-primary font-sans mb-4">
            {t('faq.title', 'Frequently Asked Questions')}
          </h2>
          <p className="text-lg text-text-secondary">
            {t('faq.subtitle', 'Everything you need to know about the platform.')}
          </p>
        </div>

        <div className="bg-background-primary rounded-2xl border border-border shadow-sm overflow-hidden">
          {faqItems.map((item, index) => (
            <FAQItem
              key={index}
              question={item.question}
              answer={item.answer}
              isOpen={openIndex === index}
              onClick={() => setOpenIndex(openIndex === index ? null : index)}
            />
          ))}
        </div>

        {/* Contact Support Box */}
        <div className="mt-10 p-6 rounded-xl bg-background-primary border border-border flex flex-col md:flex-row items-center justify-between gap-6 text-center md:text-left shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-primary-500/10 flex items-center justify-center shrink-0">
              <MessageCircle size={24} className="text-primary-600 dark:text-primary-400" />
            </div>
            <div>
              <h4 className="font-bold text-text-primary">Still have questions?</h4>
              <p className="text-sm text-text-secondary">Can’t find the answer you’re looking for? Please chat to our friendly team.</p>
            </div>
          </div>
          <a href="/contact" className="btn btn-secondary whitespace-nowrap">
            Get in touch
          </a>
        </div>
      </div>
    </section>
  );
};

export default FAQSection;