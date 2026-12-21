import { usePhotoPreparation } from '@/hooks/use-photo-preparation';
import { photoAcceptWithGif, preparePhoto } from '@/lib/prepare-photo';

export default function PhotoFileInput({
    required,
    disabled,
    className,
    onPhoto,
}: {
    required?: boolean;
    disabled?: boolean;
    className?: string;
    onPhoto: (file: File | null) => void;
}) {
    const { pending, error, prepare, reset, limits } = usePhotoPreparation();
    return (
        <>
            <input
                type="file"
                required={required}
                disabled={disabled}
                className={className}
                accept={photoAcceptWithGif}
                aria-busy={pending}
                onChange={async (event) => {
                    const input = event.currentTarget;
                    const file = input.files?.[0];
                    onPhoto(null);
                    input.setCustomValidity(file ? 'Preparing photo…' : '');
                    if (!file) {
                        reset();
                        return;
                    }
                    await prepare(
                        () => preparePhoto(file, limits.profile, true),
                        (photo) => {
                            input.setCustomValidity('');
                            onPhoto(photo);
                        },
                    );
                    if (
                        input.files?.[0] === file &&
                        input.validity.customError
                    ) {
                        input.value = '';
                        input.setCustomValidity('');
                    }
                }}
            />
            {pending && <span role="status">Preparing photo…</span>}
            {error && <span role="alert">{error}</span>}
        </>
    );
}
