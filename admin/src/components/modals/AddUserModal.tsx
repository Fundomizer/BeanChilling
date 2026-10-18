import AppSelectField, { type SelectOption } from "@/components/forms/AppSelectField";
import AppTextInputField from "@/components/forms/AppTextInputField";
import { Button } from "@/components/untitled-ui/base/buttons/button";
import { isApiError } from "@/services/client_services";
import { CheckCircle } from "@untitledui/icons";
import { useState } from "react";
import { Dialog, DialogTrigger, Form, Modal, ModalOverlay } from "react-aria-components";
import { addUser } from "@/services/users_services";

const ROLE_OPTIONS: SelectOption[] = [
    { id: "farm_owner", label: "Farmer" },
    { id: "coffee_roaster", label: "Roaster" },
];

type Status =
    | { state: "idle" }
    | { state: "submitting" }
    | { state: "success"; name: string }
    | { state: "error"; message: string };

function describeError(err: unknown): string {
    if (!isApiError(err)) return "Can't reach the server. Please try again.";
    if (err.code === "email_already_registered") return "An account with this email already exists.";
    if (err.code === "validation_error") {
        const [field, messages] = Object.entries(err.details?.details ?? {})[0] ?? [];
        return field ? `${field}: ${messages[0]}` : "Please check the form fields.";
    }
    return `Could not create the user (${err.code}).`;
}

export default function AddUserModal({ onCreated }: { onCreated?: () => void }) {
    const [isOpen, setIsOpen] = useState(false);
    const [status, setStatus] = useState<Status>({ state: "idle" });

    const isSubmitting = status.state === "submitting";

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        const formData = new FormData(e.currentTarget); // read before any await

        setStatus({ state: "submitting" });

        try {
            const created = await addUser({
                firstName: String(formData.get("fName") ?? ""),
                lastName: String(formData.get("lName") ?? ""),
                email: String(formData.get("email") ?? ""),
                password: String(formData.get("password") ?? ""),
                role: String(formData.get("role") ?? ""),
            });
            setStatus({ state: "success", name: `${created.fname} ${created.lname}` });
            onCreated?.(); // refresh the table behind the modal
        } catch (err) {
            setStatus({ state: "error", message: describeError(err) });
        }
    }

    return (
        <DialogTrigger
            isOpen={isOpen}
            onOpenChange={(open) => {
                setIsOpen(open);
                if (!open) setStatus({ state: "idle" }); // next open starts clean
            }}
        >
            <Button
                className="bg-[var(--secondary-accent-color)] hover:bg-[var(--main-accent-color)]"
                color="primary"
            >
                Add User
            </Button>

            {/* Can't be dismissed mid-request, so a late response never lands on a closed modal */}
            <ModalOverlay
                className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
                isDismissable={!isSubmitting}
                isKeyboardDismissDisabled={isSubmitting}
            >
                <Modal className="w-full max-w-lg rounded-xl bg-primary shadow-xl outline-none">
                    <Dialog className="p-6 outline-none">
                        {status.state === "success" ? (
                            <div role="status" className="flex flex-col items-center gap-3 py-6 text-center">
                                <CheckCircle className="size-12 text-fg-success-secondary" />
                                <h2 className="text-xl font-semibold">User added successfully</h2>
                                <p className="text-sm text-tertiary">{status.name} can now sign in.</p>
                                <div className="mt-4 flex gap-2">
                                    <Button color="secondary" onPress={() => setStatus({ state: "idle" })}>
                                        Add another
                                    </Button>
                                    <Button
                                        slot="close"
                                        color="primary"
                                        className="bg-[var(--secondary-accent-color)] hover:bg-[var(--main-accent-color)]"
                                    >
                                        Done
                                    </Button>
                                </div>
                            </div>
                        ) : (
                            <>
                                <h2 className="mb-6 text-xl font-semibold">Add User</h2>
                                <Form className="flex flex-col gap-4" onSubmit={handleSubmit}>
                                    <AppTextInputField label="First Name" name="fName" isRequired />
                                    <AppTextInputField label="Last Name" name="lName" isRequired />
                                    <AppTextInputField label="Email" name="email" type="email" isRequired />
                                    <AppTextInputField label="Password" name="password" type="password" isRequired />
                                    <AppSelectField
                                        label="Role"
                                        name="role"
                                        options={ROLE_OPTIONS}
                                        defaultSelectedKey="farm_owner"
                                        isRequired
                                    />

                                    {status.state === "error" && (
                                        <p role="alert" className="text-sm text-error-primary">
                                            {status.message}
                                        </p>
                                    )}

                                    <div className="mt-4 flex justify-end gap-2">
                                        <Button type="button" slot="close" color="secondary" isDisabled={isSubmitting}>
                                            Cancel
                                        </Button>
                                        <Button
                                            type="submit"
                                            color="primary"
                                            isDisabled={isSubmitting}
                                            className="bg-[var(--secondary-accent-color)] hover:bg-[var(--main-accent-color)]"
                                        >
                                            {isSubmitting ? "Adding..." : "Add User"}
                                        </Button>
                                    </div>
                                </Form>
                            </>
                        )}
                    </Dialog>
                </Modal>
            </ModalOverlay>
        </DialogTrigger>
    );
}