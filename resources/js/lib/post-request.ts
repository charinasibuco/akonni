import type { SendPost, UploadResult } from './post-uploads';
import { videoMessage } from './photo-inspection';

export function postRequest(
    urlFor: (action: 'publish' | 'check' | 'cancel', id: string) => string,
): SendPost {
    return (action, userId, job, signal, progress) =>
        new Promise<UploadResult>((resolve, reject) => {
            signal.throwIfAborted();
            const xhr = new XMLHttpRequest();
            const cancel = () => xhr.abort();
            const fail = () =>
                reject(new Error('The request could not be confirmed.'));
            xhr.open(
                action === 'check' ? 'GET' : 'POST',
                urlFor(action, job.id),
            );
            xhr.timeout = 90_000;
            xhr.responseType = 'json';
            xhr.setRequestHeader('Accept', 'application/json');
            xhr.setRequestHeader('X-Akonni-Image-Workflow', 'master-v1');
            xhr.setRequestHeader('X-Akonni-Post-User', String(userId));
            xhr.setRequestHeader('X-Akonni-Submission-Id', job.id);
            const token = document.cookie.match(
                /(?:^|;\s*)XSRF-TOKEN=([^;]+)/,
            )?.[1];
            if (action !== 'check') {
                if (!token) return resolve({ auth: true });
                xhr.setRequestHeader('X-XSRF-TOKEN', decodeURIComponent(token));
            }
            xhr.onerror = xhr.onabort = xhr.ontimeout = fail;
            xhr.onloadend = () => signal.removeEventListener('abort', cancel);
            xhr.onload = () => {
                const status = xhr.status;
                const result = xhr.response as {
                    id?: number;
                    cancelled?: boolean;
                    errors?: Record<string, string[]>;
                } | null;
                if (xhr.getResponseHeader('X-Akonni-Account-Changed') === '1')
                    return resolve({ changed: true });
                if (
                    [401, 403, 419].includes(status) ||
                    (xhr.responseURL &&
                        new URL(xhr.responseURL).pathname === '/login')
                )
                    return resolve({ auth: true });
                if (status === 404 && action === 'check')
                    return resolve({ missing: true });
                if (status === 410) return resolve({ gone: true });
                if (status === 409)
                    return resolve({
                        error: 'This submission has different content. Check the original post before trying again.',
                    });
                if (status === 422) {
                    const messages = Object.values(result?.errors ?? {}).flat();
                    const reason = messages.find(
                        (value) =>
                            value === videoMessage ||
                            [
                                'This image exceeds the master file size limit.',
                                'This image exceeds the permitted dimensions or pixel count.',
                                'The JPEG orientation is invalid.',
                                'Choose a complete, supported image.',
                                'The photos must be 6 MB or less combined.',
                                'This image needs more memory than is available. Choose a smaller copy.',
                            ].includes(value),
                    );
                    return resolve({
                        error:
                            reason ??
                            'Check the photos and caption, then try again.',
                    });
                }
                if (status === 429)
                    return resolve({
                        error: 'Please wait a moment before trying again.',
                    });
                if (status === 200 && action === 'cancel' && result?.cancelled)
                    return resolve({ cancelled: true });
                if (
                    (status === 200 || status === 201) &&
                    result?.id &&
                    Number.isSafeInteger(result.id) &&
                    result.id > 0
                )
                    return resolve({ id: result.id });
                fail();
            };
            let data: FormData | null = null;
            if (action === 'publish') {
                data = new FormData();
                data.append('body', job.draft!.body);
                data.append('visibility', job.draft!.visibility);
                for (const file of job.prepared!) data.append('images[]', file);
                xhr.upload.onprogress = (event) =>
                    progress(
                        event.loaded,
                        event.lengthComputable ? event.total : 0,
                    );
                xhr.upload.onload = (event) =>
                    progress(event.loaded, event.total || event.loaded);
            }
            signal.addEventListener('abort', cancel, { once: true });
            xhr.send(data);
        });
}
