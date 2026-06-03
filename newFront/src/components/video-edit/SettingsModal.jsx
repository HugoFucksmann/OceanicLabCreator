import React from 'react';
import { X, Monitor, Square, Clock, Layers, Cpu } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const RESOLUTIONS = (t) => [
  { value: '720p', label: t('settings.resolutions.720p') },
  { value: '1080p', label: t('settings.resolutions.1080p') },
  { value: '4K', label: t('settings.resolutions.4K') },
];

const ASPECT_RATIOS = (t) => [
  { value: '16:9', label: t('settings.aspectRatios.16:9') },
  { value: '9:16', label: t('settings.aspectRatios.9:16') },
  { value: '1:1', label: t('settings.aspectRatios.1:1') },
];

const DURATIONS = (t) => [
  { value: '4', label: t('settings.durations.4') },
  { value: '8', label: t('settings.durations.8') },
];

const VIDEO_COUNTS = [1, 2, 3, 4];

export const SettingsModal = ({
  isOpen,
  onClose,
  resolution,
  setResolution,
  aspectRatio,
  setAspectRatio,
  duration,
  setDuration,
  videoCount,
  setVideoCount,
  model,
  setModel,
  veoModels = [],
}) => {
  const { t } = useTranslation('videoEdit');
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-md p-4">
      <div className="bg-background-secondary/95 backdrop-blur-xl border border-white/10 rounded-xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-white/10">
          <div className="flex items-center gap-2">
            <Monitor size={20} className="text-primary-500" />
            <h2 className="text-lg font-semibold text-text-primary">{t('settings.title')}</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 hover:bg-neutral-100 dark:hover:bg-white/10 rounded transition-colors"
          >
            <X size={20} className="text-text-secondary" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 space-y-6">
          {/* Resolution */}
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Monitor size={14} className="text-primary-400" />
              <label className="text-sm font-medium text-text-primary">{t('settings.resolution')}</label>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {RESOLUTIONS(t).map((res) => (
                <button
                  key={res.value}
                  onClick={() => setResolution(res.value)}
                  className={`px-3 py-2 rounded-md text-sm transition-all ${resolution === res.value
                      ? 'bg-primary-500 text-white shadow-lg shadow-primary-500/20'
                      : 'bg-neutral-100 dark:bg-neutral-800 text-text-secondary hover:bg-neutral-200 dark:hover:bg-neutral-700'
                    }`}
                >
                  {res.label}
                </button>
              ))}
            </div>
          </div>

          {/* Aspect Ratio */}
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Square size={14} className="text-primary-400" />
              <label className="text-sm font-medium text-text-primary">{t('settings.aspectRatio')}</label>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {ASPECT_RATIOS(t).map((ratio) => (
                <button
                  key={ratio.value}
                  onClick={() => setAspectRatio(ratio.value)}
                  className={`px-3 py-2 rounded-md text-sm transition-all ${aspectRatio === ratio.value
                      ? 'bg-primary-500 text-white shadow-lg shadow-primary-500/20'
                      : 'bg-neutral-100 dark:bg-neutral-800 text-text-secondary hover:bg-neutral-200 dark:hover:bg-neutral-700'
                    }`}
                >
                  {ratio.label}
                </button>
              ))}
            </div>
          </div>

          {/* Duration */}
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Clock size={14} className="text-primary-400" />
              <label className="text-sm font-medium text-text-primary">{t('settings.duration')}</label>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {DURATIONS(t).map((dur) => (
                <button
                  key={dur.value}
                  onClick={() => setDuration(dur.value)}
                  className={`px-3 py-2 rounded-md text-sm transition-all ${duration === dur.value
                      ? 'bg-primary-500 text-white shadow-lg shadow-primary-500/20'
                      : 'bg-neutral-100 dark:bg-neutral-800 text-text-secondary hover:bg-neutral-200 dark:hover:bg-neutral-700'
                    }`}
                >
                  {dur.label}
                </button>
              ))}
            </div>
          </div>

          {/* Video Count */}
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Layers size={14} className="text-primary-400" />
              <label className="text-sm font-medium text-text-primary">{t('settings.videoCount')}</label>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {VIDEO_COUNTS.map((count) => (
                <button
                  key={count}
                  onClick={() => setVideoCount(count)}
                  className={`px-3 py-2 rounded-md text-sm transition-all ${videoCount === count
                      ? 'bg-primary-500 text-white shadow-lg shadow-primary-500/20'
                      : 'bg-neutral-100 dark:bg-neutral-800 text-text-secondary hover:bg-neutral-200 dark:hover:bg-neutral-700'
                    }`}
                >
                  {count}
                </button>
              ))}
            </div>
          </div>

          {/* Model Selection */}
          {veoModels.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Cpu size={14} className="text-primary-400" />
                <label className="text-sm font-medium text-text-primary">{t('settings.model')}</label>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {veoModels.map((m) => (
                  <button
                    key={m.id}
                    onClick={() => setModel(m.id)}
                    className={`px-3 py-2 rounded-md text-sm transition-all font-medium ${model === m.id
                        ? 'bg-primary-500 text-white shadow-lg shadow-primary-500/20'
                        : 'bg-neutral-100 dark:bg-neutral-800 text-text-secondary hover:bg-neutral-200 dark:hover:bg-neutral-700'
                      }`}
                  >
                    {m.display_name || m.name}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-white/10">
          <button
            onClick={onClose}
            className="w-full px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-md transition-colors font-medium shadow-lg shadow-primary-500/20"
          >
            {t('settings.done')}
          </button>
        </div>
      </div>
    </div>
  );
};
