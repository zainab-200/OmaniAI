import { SVGAttributes } from 'react';

// OmaniAI mark: an open ring (the platform) with a spark (AI) in the gap.
export default function AppLogoIcon(props: SVGAttributes<SVGElement>) {
    return (
        <svg {...props} viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <path d="M25.53 11.5A11 11 0 1 1 17.91 6.17" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
            <circle cx="16" cy="17" r="3.4" />
            <path d="M25.5 1.8 26.9 5.6 30.7 7 26.9 8.4 25.5 12.2 24.1 8.4 20.3 7 24.1 5.6Z" />
        </svg>
    );
}
