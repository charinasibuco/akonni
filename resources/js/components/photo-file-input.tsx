import { usePhotoPreparation } from '@/hooks/use-photo-preparation';
import { photoAcceptWithGif, preparePhoto } from '@/lib/prepare-photo';
import {
    PhotoThumbnail,
    PhotoUploadFeedback,
} from '@/components/photo-upload-feedback';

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
    const { pending, error, message, previews, prepare, reset, limits } =
        usePhotoPreparation();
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
                        (report) =>
                            preparePhoto(file, limits.profile, true, report),
                        (photo) => {
                            input.setCustomValidity('');
                            onPhoto(photo);
                        },
                        { files: [file] },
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
            {pending && (
                <span className="flex items-center gap-2">
                    {previews.map(({ file, image }) => (
                        <PhotoThumbnail
                            key={file.name}
                            file={file}
                            image={image}
                        />
                    ))}
                    <PhotoUploadFeedback message={message} />
                </span>
            )}
            {error && <span role="alert">{error}</span>}
        </>
    );
}
