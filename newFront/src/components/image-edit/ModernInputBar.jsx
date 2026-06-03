import { Image as ImageIcon, Upload, Zap } from 'lucide-react';
import { useImageEditStore } from '../../store/useImageEditStore';
import { useImageSelection } from '../../hooks/useImageSelection';
import { EditInputBar } from '../ui/EditInputBar';
import { ChipSelector } from './ChipSelector';
import { useTranslation } from 'react-i18next';

import { useModelsStore } from '../../store/useModelsStore';

export const ModernInputBar = ({ onSend, onRecenter, onOpenSettings, cost }) => {
  const { t } = useTranslation('imageEdit');
  const { isGenerating, activeImage, addInputImage, generationParams } = useImageEditStore();
  const { selectImage } = useImageSelection();
  const { models } = useModelsStore();

  const handleLibrarySelect = () => {
    selectImage((croppedUrl) => {
      addInputImage({
        id: crypto.randomUUID(),
        src: croppedUrl,
        asset_url: croppedUrl,
        file: null,
        type: 'image',
      });
    });
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const objectUrl = URL.createObjectURL(file);
      addInputImage({
        id: crypto.randomUUID(),
        src: objectUrl,
        asset_url: objectUrl,
        file: file,
      });
    }
  };

  const selectedModel = models.find(m => m.id === generationParams.modelId);
  const modelName = selectedModel?.display_name || (selectedModel?.id?.includes('pro') ? 'Gemini Pro' : 'Gemini');
  const aspectRatio = generationParams.aspectRatio || '1:1';
  const configSummary = `${modelName} • ${aspectRatio}`;

  return (
    <>
      <EditInputBar
        onSend={onSend}
        onOpenSettings={onOpenSettings}
        isGenerating={isGenerating}
        placeholder={t('input.placeholder')}
        loadingMessage={t('input.generating')}
        showSettings={true}
        topLeftSlot={
          <ChipSelector onRecenter={onRecenter} isDisabled={!activeImage} />
        }
        topRightSlot={
          <div className="flex items-center gap-3">
            <span className="hidden md:block text-xs font-medium text-neutral-400 select-none">
              {configSummary}
            </span>
            <div className="flex items-center gap-1 text-xs font-semibold text-text-secondary border-l border-white/10 pl-3">
              <Zap className="w-3 h-3 text-amber-500 fill-amber-500" />
              <span className="text-neutral-300">{cost}</span>
            </div>
          </div>
        }
        leftInputSlot={
          <button
            type="button"
            onClick={handleLibrarySelect}
            className="p-2 text-text-secondary hover:text-text-primary hover:bg-background-secondary rounded-lg transition-colors flex-shrink-0"
            title={t('input.addReferenceImage', 'Add Reference Image')}
          >
            <ImageIcon size={20} />
          </button>
        }
      />
    </>
  );
};
