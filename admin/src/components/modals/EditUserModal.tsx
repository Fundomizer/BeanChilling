// src/components/modals/EditUserModal.tsx
import { useState } from "react";
import { CheckCircle } from "@untitledui/icons";
import { Dialog, Form, Modal, ModalOverlay } from "react-aria-components";
import AppTextInputField from "@/components/forms/AppTextInputField";
import { Button } from "@/components/untitled-ui/base/buttons/button";
import { updateUser, type UpdateUserInput } from "@/services/users_services";
import type { User } from "@/types/user";
import { describeUserError } from "./userFormError";


type Status =
    | { state: "idle" }
    | { state: "submitting" }
    | { state: "success"; name: string }
    | { state: "error"; message: string };

interface FormValues {
    firstName: string;
    lastName: string;
    email: string;
}

/** Only the fields that differ from the stored user, trimmed. */
function getChanges(user: User, values: FormValues): UpdateUserInput {
    const changes: UpdateUserInput = {};
    const firstName = values.firstName.trim();
    const lastName = values.lastName.trim();
    const email = values.email.trim();

    if (firstName !== user.fname) changes.firstName = firstName;
    if (lastName !== user.lname) changes.lastName = lastName;
    if (email !== user.email) changes.email = email;
    return changes;
}

interface EditUserModalProps {
    /** The user being edited. null keeps the modal closed. */
    user: User | null;
    onClose: () => void;
    /** Called after a successful save, so the page can refetch its table. */
    onUpdated?: () => void;
}

export default function EditUserModal({ user, onClose, onUpdated }: EditUserModalProps) {
    if (!user) return null;
    // key={user.id}: the form remounts for each user, so its fields start from that user's data
    return <EditUserDialog key={user.id} user={user} onClose={onClose} onUpdated={onUpdated} />;
}

function EditUserDialog({ user, onClose, onUpdated }: { user: User; onClose: () => void; onUpdated?: () => void }) {
    const [values, setValues] = useState<FormValues>({
        firstName: user.fname,
        lastName: user.lname,
        email: user.email ?? "",
    });
    const [status, setStatus] = useState<Status>({ state: "idle" });

    const isSubmitting = status.state === "submitting";
    const changes = getChanges(user, values);
    const isDirty = Object.keys(changes).length > 0;

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        if (!isDirty) return;

        setStatus({ state: "submitting" });

        try {
            await updateUser(user.id, changes);
            setStatus({ state: "success", name: `${values.firstName.trim()} ${values.lastName.trim()}` });
            onUpdated?.();
        } catch (err) {
            setStatus({ state: "error", message: describeUserError(err) });
        }
    }

    return (
        <ModalOverlay
            isOpen
            onOpenChange={(open) => {
                if (!open) onClose();
            }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
            isDismissable={!isSubmitting}
            isKeyboardDismissDisabled={isSubmitting}
        >
            <Modal className="w-full max-w-lg rounded-xl bg-primary shadow-xl outline-none">
                <Dialog className="p-6 outline-none">
                    {status.state === "success" ? (
                        <div role="status" className="flex flex-col items-center gap-3 py-6 text-center">
                            <CheckCircle className="size-12 text-fg-success-secondary" />
                            <h2 className="text-xl font-semibold">Changes saved</h2>
                            <p className="text-sm text-tertiary">{status.name}'s details were updated.</p>
                            <Button color="primary" className="mt-4" onPress={onClose}>
                                Done
                            </Button>
                        </div>
                    ) : (
                        <>
                            <h2 className="mb-6 text-xl font-semibold">Edit User</h2>
                            <Form className="flex flex-col gap-4" onSubmit={handleSubmit}>
                                <AppTextInputField
                                    label="First Name"
                                    name="fName"
                                    isRequired
                                    value={values.firstName}
                                    onChange={(v) => setValues((s) => ({ ...s, firstName: v }))}
                                />
                                <AppTextInputField
                                    label="Last Name"
                                    name="lName"
                                    isRequired
                                    value={values.lastName}
                                    onChange={(v) => setValues((s) => ({ ...s, lastName: v }))}
                                />
                                <AppTextInputField
                                    label="Email"
                                    name="email"
                                    type="email"
                                    isRequired
                                    value={values.email}
                                    onChange={(v) => setValues((s) => ({ ...s, email: v }))}
                                />

                                {status.state === "error" && (
                                    <p role="alert" className="text-sm text-error-primary">
                                        {status.message}
                                    </p>
                                )}

                                <div className="mt-4 flex justify-end gap-2">
                                    <Button type="button" color="secondary" isDisabled={isSubmitting} onPress={onClose}>
                                        Cancel
                                    </Button>
                                    <Button type="submit" color="primary" isDisabled={isSubmitting || !isDirty}>
                                        {isSubmitting ? "Saving..." : "Save changes"}
                                    </Button>
                                </div>
                            </Form>
                        </>
                    )}
                </Dialog>
            </Modal>
        </ModalOverlay>
    );
}