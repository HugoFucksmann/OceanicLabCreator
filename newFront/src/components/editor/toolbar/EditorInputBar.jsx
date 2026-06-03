import React, { useState } from 'react';
import { Send, Loader2 } from 'lucide-react';
import EditorToolbar from './EditorToolbar';
import { useEditorStore } from '../../../store/useEditorStore';

const EditorInputBar = ({ onSend }) => {
    const [prompt, setPrompt] = useState('');
    const { isProcessing } = useEditorStore();

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!prompt.trim() || isProcessing) return;
        onSend(prompt);
        setPrompt('');
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSubmit(e);
        }
    };

    return (
        <div className="w-full max-w-3xl mx-auto p-4">
            <div className="bg-neutral-900/90 backdrop-blur-md border border-neutral-800 rounded-2xl shadow-2xl overflow-hidden">

                {/* Toolbar Section */}
                <div className="px-4 py-2 border-b border-neutral-800 bg-neutral-950/50 flex justify-center">
                    <EditorToolbar />
                </div>

                {/* Input Section */}
                <form onSubmit={handleSubmit} className="relative p-2 flex items-end gap-2">
                    <textarea
                        value={prompt}
                        onChange={(e) => setPrompt(e.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder="Describe what you want to change or generate..."
                        className="w-full bg-transparent text-white placeholder-neutral-500 text-sm p-3 min-h-[50px] max-h-[150px] resize-none focus:outline-none"
                        rows={1}
                        disabled={isProcessing}
                    />

                    <button
                        type="submit"
                        disabled={!prompt.trim() || isProcessing}
                        className="p-3 rounded-xl bg-primary-600 text-white hover:bg-primary-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors mb-1"
                    >
                        {isProcessing ? <Loader2 className="animate-spin" size={20} /> : <Send size={20} />}
                    </button>
                </form>
            </div>
        </div>
    );
};

export default EditorInputBar;
