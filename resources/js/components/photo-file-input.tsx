import { usePhotoPreparation } from '@/hooks/use-photo-preparation';
import { preparePhoto } from '@/lib/prepare-photo';

export default function PhotoFileInput({
    name,
    required,
    disabled,
    className,
    onPhoto,
}: {
    name: string;
    required?: boolean;
    disabled?: boolean;
    className?: string;
    onPhoto?: (file: File | null) => void;
}) {
    const { pending, error, prepare, reset, limits } = usePhotoPreparation();
    return (
        <>
            <input
                type="file"
                name={name}
                required={required}
                disabled={disabled}
                className={className}
                accept="image/jpeg,image/png,image/webp,image/gif"
                aria-busy={pending}
                onChange={async (event) => {
                    const input = event.currentTarget;
                    const file = input.files?.[0];
                    input.setCustomValidity(file ? 'Preparing photo…' : '');
                    if (!file) {
                        reset();
                        onPhoto?.(null);
                        return;
                    }
                    await prepare(
                        () => preparePhoto(file, limits.profile, true),
                        (photo) => {
                            if (photo !== file) {
                                const transfer = new DataTransfer();
                                transfer.items.add(photo);
                                input.files = transfer.files;
                            }
                            input.setCustomValidity('');
                            onPhoto?.(photo);
                        },
                    );
                    if (
                        input.files?.[0] === file &&
                        input.validity.customError
                    ) {
                        input.value = '';
                        input.setCustomValidity('');
                        onPhoto?.(null);
                    }
                }}
            />
            {pending && <span role="status">Preparing photo…</span>}
            {error && <span role="alert">{error}</span>}
        </>
    );
}
