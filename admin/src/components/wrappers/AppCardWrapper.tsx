import { cx } from "@/utils/cx";
import type { ComponentProps, ReactNode } from "react";

interface CardHeaderProps {
    icon?: ReactNode;
    title: string;
    description?: string;
    right?: ReactNode;
}

interface AppCardWrapperProps extends ComponentProps<"section"> {
    header?: CardHeaderProps;
}

export default function AppCardWrapper({ className, header, children, ...props }: AppCardWrapperProps) {
    return (
        <section className={cx("overflow-hidden rounded-xl border border-secondary bg-primary shadow-xs", className)} {...props}>
            {header && (
                <header className="flex items-start justify-between gap-4 border-b border-secondary px-6 py-5">
                    <div className="flex items-start gap-3">
                        {header.icon && (
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-secondary text-tertiary">
                                {header.icon}
                            </div>
                        )}
                        <div>
                            <h2 className="text-md font-semibold text-primary">{header.title}</h2>
                            {header.description && <p className="mt-1 text-sm text-tertiary">{header.description}</p>}
                        </div>
                    </div>
                    {header.right}
                </header>
            )}
            {children}
        </section>
    );
}