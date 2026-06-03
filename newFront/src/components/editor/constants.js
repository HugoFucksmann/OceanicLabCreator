import { RotateCcw, Palette, Move, Layers, Edit } from 'lucide-react';

export const EDITOR_TOOLS = {
    CLEAR: 'clear',
    BACKGROUND: 'background',
    RESIZE: 'resize',
    COMPOSITION: 'composition',
    ADJUST: 'adjust',
};

export const TOOL_CONFIGS = [
    {
        id: EDITOR_TOOLS.CLEAR,
        icon: RotateCcw,
        label: 'Reset',
        action: true // It's an action, not a mode
    },
    {
        id: EDITOR_TOOLS.BACKGROUND,
        icon: Palette,
        label: 'Background',
    },
    {
        id: EDITOR_TOOLS.RESIZE,
        icon: Move,
        label: 'Resize/Crop',
    },
    {
        id: EDITOR_TOOLS.COMPOSITION,
        icon: Layers,
        label: 'Draw',
    },
    {
        id: EDITOR_TOOLS.ADJUST,
        icon: Edit,
        label: 'Adjust',
    },
];
