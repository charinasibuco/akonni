import {
    optimizePhoto,
    type PhotoReply,
    type PhotoRequest,
} from './photo-optimizer';

function send(reply: PhotoReply) {
    self.postMessage(reply);
}

self.addEventListener(
    'message',
    async ({ data }: MessageEvent<PhotoRequest>) => {
        if (
            typeof OffscreenCanvas === 'undefined' ||
            typeof createImageBitmap !== 'function' ||
            typeof OffscreenCanvas.prototype.convertToBlob !== 'function'
        ) {
            send({ unsupported: true });
            return;
        }
        try {
            const file = await optimizePhoto(data, (stage) => send({ stage }));
            send(file === data.file ? { original: true } : { file });
        } catch (error) {
            send({
                error:
                    error instanceof Error
                        ? error.message
                        : 'Photo preparation failed.',
            });
        }
    },
    { once: true },
);
