import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useVideoEditStore } from '../../store/useVideoEditStore';
import { useMediaUrl } from '../../hooks/useMediaUrl';
import { Loader2, ChevronDown } from 'lucide-react';

const ThumbnailItem = ({ item, activeVideo, setActiveVideo, isExpanded }) => {
  const { displayUrl, isLoading } = useMediaUrl(item);
  const isActive = activeVideo?.id === item.id;
  
  return (
    <div
      onClick={() => setActiveVideo(item)}
      className={`
        relative flex-shrink-0 w-24 h-24 rounded-lg overflow-hidden cursor-pointer transition-all duration-300
        bg-neutral-800
        ${isActive ? 'ring-2 ring-primary-500 scale-105' : 'hover:scale-105 hover:shadow-lg'}
        ${isExpanded ? 'opacity-100' : 'opacity-0'}
      `}
    >
      {isLoading ? (
        <div className="w-full h-full flex items-center justify-center">
          <Loader2 className="w-5 h-5 animate-spin text-neutral-500" />
        </div>
      ) : (
        <video
          src={displayUrl}
          className="w-full h-full object-cover"
          muted
          loop
          onMouseOver={(e) => e.target.play()}
          onMouseOut={(e) => e.target.pause()}
        />
      )}
      <div className="absolute inset-0 bg-black/20 opacity-0 hover:opacity-100 transition-opacity" />
    </div>
  );
};

export const VideoThumbnails = () => {
  const { sessionHistory, videoUrl, setVideo } = useVideoEditStore();
  const [isExpanded, setIsExpanded] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const wrapperRef = useRef(null);

  const latestResults = (sessionHistory || []).slice(-20);

  // Detect mobile
  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  // Close on outside click (mobile)
  useEffect(() => {
    if (!isMobile || !isExpanded) return;
    const handler = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setIsExpanded(false);
      }
    };
    const id = setTimeout(() => {
      document.addEventListener('touchstart', handler, { passive: true });
    }, 100);
    return () => {
      clearTimeout(id);
      document.removeEventListener('touchstart', handler);
    };
  }, [isExpanded, isMobile]);

  const handleMouseEnter = useCallback(() => {
    if (!isMobile) setIsExpanded(true);
  }, [isMobile]);

  const handleMouseLeave = useCallback(() => {
    if (!isMobile) setIsExpanded(false);
  }, [isMobile]);

  const handleCollapsedClick = useCallback(() => {
    if (isMobile) setIsExpanded(true);
  }, [isMobile]);

  const handleMobileCloseClick = useCallback(() => {
    setIsExpanded(false);
  }, []);

  const handleSelectVideo = useCallback((item) => {
    setVideo(item.asset_url || item.url, null);
  }, [setVideo]);

  if (!latestResults || latestResults.length === 0) {
    return null;
  }

  const activeVideo = latestResults.find(v => v.asset_url === videoUrl || v.url === videoUrl);

  return (
    <>
      <style>{`
        .scrollbar-hide::-webkit-scrollbar { display: none; }
        .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>

      <div
        ref={wrapperRef}
        className="absolute top-0 left-0 right-0 z-20"
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
      >
        {/* Collapsed indicator */}
        <div
          className={`flex items-center justify-center py-2 transition-all duration-300 ${
            isExpanded ? 'opacity-0 pointer-events-none' : 'opacity-100 cursor-pointer'
          }`}
          onClick={handleCollapsedClick}
        >
          <div className="flex items-center gap-2 text-neutral-400 text-sm bg-background-secondary/80 backdrop-blur-sm px-4 py-1.5 rounded-full border border-white/10">
            <span>
              {latestResults.length} {latestResults.length === 1 ? 'video' : 'videos'}
            </span>
            <ChevronDown size={16} className="animate-bounce" />
          </div>
        </div>

        {/* Expanded panel */}
        <div
          className={`backdrop-blur-md bg-background-secondary/90 shadow-lg transition-all duration-300 overflow-hidden ${
            isExpanded ? 'max-h-48 py-1 border-b border-white/10' : 'max-h-0 py-0'
          }`}
        >
          {isMobile && isExpanded && (
            <button
              onClick={handleMobileCloseClick}
              className="absolute top-2 right-2 z-20 w-8 h-8 flex items-center justify-center rounded-full bg-background-primary text-neutral-400 hover:text-white transition-colors"
              aria-label="Close"
            >
              <ChevronDown size={20} className="rotate-180" />
            </button>
          )}

          <div className="h-full px-4 py-4 flex gap-3 overflow-x-auto scrollbar-hide">
            {latestResults.map((item) => (
              <ThumbnailItem
                key={item.id}
                item={item}
                activeVideo={activeVideo}
                setActiveVideo={handleSelectVideo}
                isExpanded={isExpanded}
              />
            ))}
          </div>
        </div>
      </div>
    </>
  );
};
