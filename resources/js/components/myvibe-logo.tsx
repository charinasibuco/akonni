import type { CSSProperties } from 'react';

type Props = {
    className?: string;
    useBrandColors?: boolean;
};

const brandColors = {
    '--logo-primary': '#373260',
    '--logo-secondary': '#6954af',
    '--logo-accent': '#b53779',
    '--logo-smiley': '#b53779',
    '--logo-face': '#ffffff',
};

function logoColor(part: keyof typeof brandColors) {
    return `var(${part}, ${brandColors[part]})`;
}

const primary = logoColor('--logo-primary');
const secondary = logoColor('--logo-secondary');
const accent = logoColor('--logo-accent');
const smiley = logoColor('--logo-smiley');
const face = logoColor('--logo-face');

export function ChatBubbles() {
    return (
        <g aria-label="Chat bubbles">
            <path
                fill={primary}
                d="M365 239C237 96 53 239 55 363Q56 440 112 488L84 545Q70 588 119 569L181 528Q261 549 328 499C271 462 204 409 204 352C204 294 266 274 304 313Z"
            />
            <path
                fill={accent}
                d="M304 313C380 145 576 194 592 349Q601 442 515 508L534 551Q545 594 496 566L448 538Q375 558 309 511C366 472 442 413 442 351C442 290 359 270 324 340Q316 324 304 313Z"
            />
        </g>
    );
}

export default function AkonNiLogo({
    className,
    useBrandColors = false,
}: Props) {
    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="42 138 2080 452"
            role="img"
            aria-label="AkonNi"
            className={className}
            style={useBrandColors ? (brandColors as CSSProperties) : undefined}
        >
            <ChatBubbles />
            <path
                fill={primary}
                fillRule="evenodd"
                d="M599 505Q632 376 708 236C738 172 814 163 846 235Q909 364 927 497C938 590 832 592 820 525L814 488H720C704 539 680 581 633 569Q590 558 599 505ZM738 397H807Q797 340 779 294Q776 287 772 297Z"
            />
            <path
                fill={secondary}
                d="M934 232C944 164 1037 171 1030 255L1023 371L1090 301C1140 253 1206 328 1144 384L1088 430L1148 484C1199 540 1120 599 1078 552L1024 490C1036 590 938 593 935 518Q922 310 934 232Z"
            />
            <path
                fill={accent}
                fillRule="evenodd"
                d="M1289 293C1457 293 1436 574 1270 573C1104 572 1121 293 1289 293ZM1280 383C1231 382 1230 481 1278 480C1326 480 1333 383 1280 383Z"
            />
            <path
                fill={secondary}
                d="M1413 346C1416 278 1491 270 1498 332C1548 269 1632 292 1639 382L1644 512C1649 586 1544 599 1544 519L1546 428C1546 395 1502 394 1503 435L1504 514C1504 593 1397 596 1403 515Z"
            />
            <path
                fill={primary}
                d="M1642 267C1639 190 1714 159 1761 233L1853 382L1846 258C1843 179 1949 171 1953 254Q1961 413 1948 505C1938 574 1870 601 1821 522L1744 398L1758 515C1765 589 1655 598 1652 522Z"
            />
            <path
                fill={accent}
                d="M1972 365C1975 291 2091 285 2092 367L2089 506C2087 592 1964 596 1967 507Z"
            />
            <g fill={face}>
                <circle cx="2034" cy="226" r="76" fill={smiley} />
                <circle cx="2007" cy="213" r="10" />
                <circle cx="2061" cy="213" r="10" />
                <path
                    d="M2002 241Q2034 270 2066 241"
                    fill="none"
                    stroke={face}
                    strokeWidth="11"
                    strokeLinecap="round"
                />
            </g>
        </svg>
    );
}
