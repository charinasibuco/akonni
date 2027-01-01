import { Form, Head } from '@inertiajs/react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { logout } from '@/routes';
import { resend, verify } from '@/routes/registration-verification';

export default function RegistrationVerification({
    status,
}: {
    status?: string;
}) {
    return (
        <>
            <Head title="Verify your email" />
            <div className="grid gap-4">
                {status && (
                    <p role="status" className="text-sm">
                        {status === 'sent'
                            ? 'Check your inbox for the verification code.'
                            : 'We couldn’t send your code. Please try again.'}
                    </p>
                )}
                <Form
                    {...verify.form()}
                    resetOnSuccess
                    disableWhileProcessing
                    className="grid gap-3"
                >
                    {({ errors, processing }) => (
                        <>
                            <Label htmlFor="verification_code">
                                Verification code
                            </Label>
                            <Input
                                id="verification_code"
                                name="verification_code"
                                type="password"
                                autoComplete="off"
                                required
                                maxLength={75}
                                className="h-11 rounded-xl border-[#dedbef] bg-white"
                            />
                            <InputError message={errors.verification_code} />
                            <Button
                                disabled={processing}
                                className="h-11 rounded-xl bg-[#6040b9] text-white"
                            >
                                Verify email
                            </Button>
                        </>
                    )}
                </Form>
                <div className="flex flex-wrap justify-between gap-2">
                    <Form {...resend.form()} disableWhileProcessing>
                        <Button variant="link" className="text-[#6040b9]">
                            Send a new code
                        </Button>
                    </Form>
                    <Form {...logout.form()} disableWhileProcessing>
                        <Button variant="link" className="text-[#6040b9]">
                            Log out
                        </Button>
                    </Form>
                </div>
            </div>
        </>
    );
}

RegistrationVerification.layout = {
    title: 'Verify your email',
    description:
        'Enter the code from your AkonNi email. It expires in one hour.',
};
