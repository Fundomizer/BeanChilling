
import type { ReactNode } from "react";
import {
    Dialog,
    Heading,
    Modal,
    ModalOverlay,
} from "react-aria-components";
import { cx } from "@/utils/cx";

interface AppDialogProps {
    title?: string;
    children: ReactNode;
    className?: string;
    size?: "sm" | "md" | "lg" | "xl";
}

const sizes = {
    sm: "max-w-sm",
    md: "max-w-md",
    lg: "max-w-lg",
    xl: "max-w-xl",
};

export function AppDialog({
    title,
    children,
    className,
    size = "md",
}: AppDialogProps) {
    return (
        <ModalOverlay
            isDismissable
            className={cx(
                "fixed inset-0 z-50 flex items-center justify-center",
                "overflow-y-auto bg-black/50 p-4 backdrop-blur-sm",
                "data-[entering]:animate-in data-[entering]:fade-in",
                "data-[exiting]:animate-out data-[exiting]:fade-out"
            )}
        >
            <Modal className={cx("w-full outline-none", sizes[size])}>
                <Dialog
                    className={cx(
                        "rounded-xl border border-secondary",
                        "bg-primary p-6 shadow-xl outline-none",
                        className
                    )}
                >
                    {title && (
                        <Heading
                            slot="title"
                            className="mb-4 text-lg font-semibold text-primary"
                        >
                            {title}
                        </Heading>
                    )}

                    <div className="text-sm text-secondary">
                        {children}
                    </div>
                </Dialog>
            </Modal>
        </ModalOverlay>
    );
}
