export type ProfileSection =
    | 'updates'
    | 'notes'
    | 'slam-book'
    | 'friends'
    | 'photos'
    | 'music'
    | 'bulletins'
    | 'visitors'
    | 'options';

export function profileSectionFromHash(hash: string): ProfileSection {
    if (/^#?slam-book-entry-\d+$/.test(hash)) return 'slam-book';
    switch (hash.replace(/^#/, '')) {
        case 'profile-slam-book':
            return 'slam-book';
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
