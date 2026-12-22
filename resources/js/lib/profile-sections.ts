export type ProfileSection =
    | 'updates'
    | 'notes'
    | 'friends'
    | 'photos'
    | 'music'
    | 'bulletins'
    | 'visitors'
    | 'options';

export function profileSectionFromHash(hash: string): ProfileSection {
    switch (hash.replace(/^#/, '')) {
        case 'profile-testimonials':
            return 'notes';
        case 'profile-friends':
            return 'friends';
        case 'profile-media':
        case 'profile-photos':
            return 'photos';
        case 'profile-music':
            return 'music';
        case 'profile-bulletins':
            return 'bulletins';
        case 'profile-visitors':
            return 'visitors';
        case 'profile-options':
            return 'options';
        default:
            return 'updates';
    }
}
