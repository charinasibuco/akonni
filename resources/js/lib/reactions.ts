import { CircleAlert, Heart, Laugh, Plus, Smile } from 'lucide-react';

export const reactions = {
    love: { label: 'Love', icon: Heart, color: 'love' },
    happy: { label: 'Happy', icon: Smile, color: 'happy' },
    haha: { label: 'Haha', icon: Laugh, color: 'haha' },
    wow: { label: 'Wow', icon: CircleAlert, color: 'wow' },
    support: { label: 'Support', icon: Plus, color: 'support' },
};

export type Reaction = keyof typeof reactions;

export const reactionTypes = Object.keys(reactions) as Reaction[];
