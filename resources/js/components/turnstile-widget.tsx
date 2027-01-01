import { useEffect, useRef, useState } from 'react';
import InputError from '@/components/input-error';

const scriptUrl =
    'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

type Props = {
    action: 'login' | 'register';
    error?: string;
    siteKey: string | null;
};

declare global {
    interface Window {
        turnstile?: {
            render: (
                container: HTMLElement,
                options: {
                    sitekey: string;
                    action: string;
                    appearance: 'always';
                    theme: 'light';
                    size: 'compact' | 'normal';
                    'response-field': false;
                    callback: (token: string) => void;
                    'error-callback': () => void;
                    'expired-callback': () => void;
                },
            ) => string;
            remove: (widgetId: string) => void;
            reset: (widgetId: string) => void;
        };
    }
}

export default function TurnstileWidget({ action, error, siteKey }: Props) {
    const containerRef = useRef<HTMLDivElement>(null);
    const [token, setToken] = useState('');
    const [loadError, setLoadError] = useState(false);

    useEffect(() => {
        if (!siteKey || !containerRef.current) {
            return;
        }

        let disposed = false;
        let widgetId: string | undefined;
        let generation = 0;
        let size: 'compact' | 'normal' | undefined;
        let script = document.querySelector<HTMLScriptElement>(
            `script[src="${scriptUrl}"]`,
        );

        const renderWidget = () => {
            if (disposed || !containerRef.current) {
                return;
            }

            if (!window.turnstile) {
                setLoadError(true);

                return;
            }

            const nextSize =
                containerRef.current.clientWidth < 300 ? 'compact' : 'normal';
            if (size === nextSize) return;

            if (widgetId) {
                window.turnstile.remove(widgetId);
                setToken('');
            }
            size = nextSize;
            const current = ++generation;
            widgetId = window.turnstile.render(containerRef.current, {
                sitekey: siteKey,
                action,
                appearance: 'always',
                theme: 'light',
                size,
                'response-field': false,
                callback: (value) => {
                    if (disposed || generation !== current) return;
                    setToken(value);
                    setLoadError(false);
                },
                'error-callback': () => {
                    if (disposed || generation !== current) return;
                    setToken('');
                    setLoadError(true);
                },
                'expired-callback': () => {
                    if (!disposed && generation === current) setToken('');
                },
            });
        };

        const handleScriptError = () => setLoadError(true);

        if (window.turnstile) {
            renderWidget();
        } else {
            const shouldAppendScript = !script;

            if (!script) {
                script = document.createElement('script');
                script.src = scriptUrl;
                script.async = true;
                script.defer = true;
            }

            script.addEventListener('load', renderWidget);
            script.addEventListener('error', handleScriptError);

            if (shouldAppendScript) {
                document.head.appendChild(script);
            }
        }

        const observer = new ResizeObserver(() => {
            if (widgetId) renderWidget();
        });
        observer.observe(containerRef.current);

        const form = containerRef.current.closest('form');
        const resetAfterSubmit = () => {
            window.setTimeout(() => {
                if (!widgetId || !window.turnstile) {
                    return;
                }

                setToken('');
                window.turnstile.reset(widgetId);
            }, 0);
        };

        form?.addEventListener('submit', resetAfterSubmit);

        return () => {
            disposed = true;
            observer.disconnect();
            script?.removeEventListener('load', renderWidget);
            script?.removeEventListener('error', handleScriptError);
            form?.removeEventListener('submit', resetAfterSubmit);

            if (widgetId && window.turnstile) {
                window.turnstile.remove(widgetId);
            }
        };
    }, [action, siteKey]);

    if (!siteKey) {
        return null;
    }

    return (
        <div className="grid min-w-0 gap-2">
            <div ref={containerRef} className="flex min-w-0 justify-center" />
            <input type="hidden" name="cf-turnstile-response" value={token} />
            <InputError
                message={
                    token
                        ? undefined
                        : (error ??
                          (loadError
                              ? 'The security check could not load. Please try again later.'
                              : undefined))
                }
            />
        </div>
    );
}
