import React from 'react';
import { useEditorStore } from '../../../store/useEditorStore';
import { TOOL_CONFIGS, EDITOR_TOOLS } from '../constants';
import { cn } from '../../../lib/utils'; // Assuming you have a utils file, or I'll create a local helper

const EditorToolbar = () => {
    const { activeTool, setActiveTool, resetEditor } = useEditorStore();

    const handleToolClick = (tool) => {
        if (tool.action) {
            if (tool.id === EDITOR_TOOLS.CLEAR) {
                // Confirm before clearing?
                if (confirm('Are you sure you want to reset the editor?')) {
                    resetEditor();
                }
            }
            return;
        }

        // Toggle tool
        setActiveTool(activeTool === tool.id ? null : tool.id);
    };

    return (
        <div className="flex items-center justify-center gap-2 p-2 bg-neutral-900 rounded-full border border-neutral-800 shadow-xl">
            {TOOL_CONFIGS.map((tool) => {
                const Icon = tool.icon;
                const isActive = activeTool === tool.id;

                return (
                    <button
                        key={tool.id}
                        onClick={() => handleToolClick(tool)}
                        className={cn(
                            "p-3 rounded-full transition-all duration-200 flex flex-col items-center justify-center gap-1 min-w-[4rem]",
                            isActive
                                ? "bg-primary-600 text-white shadow-lg shadow-primary-900/20"
                                : "text-neutral-400 hover:text-white hover:bg-neutral-800"
                        )}
                        title={tool.label}
                    >
                        <Icon size={20} />
                        <span className="text-[10px] font-medium">{tool.label}</span>
                    </button>
                );
            })}
        </div>
    );
};

// Simple utility if cn is not available globally yet
function cn(...classes) {
    return classes.filter(Boolean).join(' ');
}

export default EditorToolbar;
