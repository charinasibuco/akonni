import type { SVGAttributes } from 'react';
import { ChatBubbles } from '@/components/myvibe-logo';

export default function AppLogoIcon(props: SVGAttributes<SVGElement>) {
    return (
        <svg
            {...props}
            role="img"
            aria-label="AkonNi"
            viewBox="42 100 565 565"
            xmlns="http://www.w3.org/2000/svg"
        >
            <ChatBubbles />
        </svg>
    );
}
