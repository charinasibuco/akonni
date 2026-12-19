import MemberAvatar from '@/components/member-avatar';
import { Form, Head, Link } from '@inertiajs/react';
import type { ReactNode } from 'react';

export function SocialPage({
    title,
    children,
}: {
    title: string;
    children: ReactNode;
}) {
    return (
        <>
            <Head title={title} />
            <div className="myvibe-social-content mx-auto w-full max-w-5xl min-w-0 space-y-5 rounded-3xl p-4 sm:p-6">
                <header className="myvibe-profile-heading">
                    <p className="text-xs font-bold tracking-[.18em] text-violet-500 uppercase">
                        Your space. Your music. Your vibe.
                    </p>
                    <h1
                        className="mt-1 text-3xl font-black"
                        style={{
                            color: 'var(--myvibe-text-color, #292550)',
                            fontFamily: 'var(--myvibe-heading-font, inherit)',
                        }}
                    >
                        {title}
                    </h1>
                </header>
                {children}
            </div>
        </>
    );
}

export function Card({
    title,
    action,
    children,
    id,
}: {
    title: string;
    children: ReactNode;
    id?: string;
    action?: ReactNode;
}) {
    return (
        <section
            id={id}
            className="myvibe-panel rounded-3xl border border-indigo-100 bg-white p-5 shadow-sm sm:p-6"
            style={{
                backgroundColor:
                    'color-mix(in srgb, var(--myvibe-panel-color, white) var(--myvibe-panel-transparency, 100%), transparent)',
                borderColor:
                    'var(--myvibe-panel-border, var(--myvibe-accent-color, #e0e7ff))',
                borderWidth: 'var(--myvibe-panel-border-width, 1px)',
                borderStyle: 'var(--myvibe-panel-border-style, solid)',
                borderRadius: 'var(--myvibe-panel-radius, 1.5rem)',
                color: 'var(--myvibe-text-color, #26213f)',
            }}
        >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <h2
                    className="text-lg font-extrabold"
                    style={{
                        fontFamily: 'var(--myvibe-heading-font, inherit)',
                    }}
                >
                    {title}
                </h2>
                {action}
            </div>
            {children}
        </section>
    );
}

export function Field({
    label,
    name,
    type = 'text',
    required = false,
    defaultValue,
    ...props
}: {
    label: string;
    name: string;
    type?: string;
    required?: boolean;
    defaultValue?: string | number;
    [key: string]: unknown;
}) {
    return (
        <label className="grid gap-1.5 text-sm font-semibold text-slate-700">
            {label}
            <input
                name={name}
                type={type}
                required={required}
                defaultValue={defaultValue}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 font-normal outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-100"
                {...props}
            />
        </label>
    );
}

export function Submit({ children = 'Save' }: { children?: ReactNode }) {
    return (
        <button className="myvibe-primary rounded-full bg-[#514a88] px-5 py-2.5 text-sm font-bold text-white hover:brightness-95">
            {children}
        </button>
    );
}

export function Person({
    avatarUrl,
    name,
    username,
    url,
}: {
    name: string;
    username: string;
    url?: string;
    avatarUrl?: string | null;
}) {
    return (
        <Link
            href={url ?? `/members/${username}`}
            className="myvibe-link inline-flex max-w-full items-center gap-2 align-middle font-bold hover:underline"
            style={{ color: 'var(--myvibe-link-color, #5b21b6)' }}
        >
            <MemberAvatar name={name} avatarUrl={avatarUrl} />
            <span className="min-w-0 wrap-anywhere">
                {name}
                <span className="myvibe-muted ml-2 text-sm font-normal text-slate-500">
                    @{username}
                </span>
            </span>
        </Link>
    );
}

export function PostForm() {
    return (
        <Form action="/posts" method="post" className="grid gap-3">
            <textarea
                name="body"
                required
                maxLength={1000}
                placeholder="What’s your vibe today?"
                className="min-h-24 rounded-2xl border border-slate-200 p-3"
            />
            <select
                name="visibility"
                className="w-fit rounded-xl border border-slate-200 px-3 py-2"
            >
                <option value="public">Everyone</option>
                <option value="friends">Friends</option>
                <option value="private">Just me</option>
            </select>
            <Submit>Share update</Submit>
        </Form>
    );
}
