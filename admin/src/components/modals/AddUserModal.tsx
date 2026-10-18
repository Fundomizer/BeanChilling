import { useState } from "react";
import { Dialog, DialogTrigger, Form, Modal, ModalOverlay } from "react-aria-components";
import AppSelectField, { type SelectOption } from "@/components/forms/AppSelectField";
import AppTextInputField from "@/components/forms/AppTextInputField";
import { Button } from "@/components/untitled-ui/base/buttons/button";
import { addUser } from "@/services/users_services";
import { isApiError } from "@/services/client_services";

const ROLE_OPTIONS: SelectOption[] = [
    { id: "farm_owner", label: "Farmer" }, // TODO defualts to farmer for now. Will add ways to add admins later on if need be
];

export default function AddUserModal({ onCreated }: { onCreated?: () => void }) {
    const [isOpen, setIsOpen] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        const formData = new FormData(e.currentTarget); // read before any await

        setIsSubmitting(true);
        setErrorMessage("");

        try {
            await addUser({
                firstName: String(formData.get("fName") ?? ""),
                lastName: String(formData.get("lName") ?? ""),
                email: String(formData.get("email") ?? ""),
                password: String(formData.get("password") ?? ""),
                role: String(formData.get("role") ?? ""),
            });
            setIsOpen(false);
            onCreated?.(); // lets the page refetch its table
        } catch (err) {
            if (!isApiError(err)) {
                setErrorMessage("Can't reach the server. Please try again.");
            } else if (err.code === "email_already_registered") {
                setErrorMessage("An account with this email already exists.");
            } else if (err.code === "validation_error") {
                const [field, messages] = Object.entries(err.details?.details ?? {})[0] ?? [];
                setErrorMessage(field ? `${field}: ${messages[0]}` : "Please check the form fields.");
            } else {
                setErrorMessage(`Could not create the user (${err.code}).`);
            }
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <DialogTrigger
            isOpen={isOpen}
            onOpenChange={(open) => {
                setIsOpen(open);
                if (!open) setErrorMessage("");
            }}
        >
            <Button
                className="bg-[var(--secondary-accent-color)] hover:bg-[var(--main-accent-color)]"
                color="primary"
            >
                Add User
            </Button>

            <ModalOverlay className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" isDismissable>
                <Modal className="w-full max-w-lg rounded-xl bg-primary shadow-xl outline-none">
                    <Dialog className="p-6 outline-none">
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

                            {errorMessage && (
                                <p role="alert" className="text-sm text-error-primary">
                                    {errorMessage}
                                </p>
                            )}

                            <div className="mt-4 flex justify-end gap-2">
                                <Button type="button" slot="close" color="secondary">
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
                    </Dialog>
                </Modal>
            </ModalOverlay>
        </DialogTrigger>
    );
}