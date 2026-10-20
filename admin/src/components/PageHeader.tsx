import type { ReactNode } from "react";

interface PageHeaderProps {
    header: string;
    description?: string;
    right?: ReactNode;
}

export default function PageHeader({ header, description, right }: PageHeaderProps) {
    return (
        <header className="flex justify-between gap-4 pb-6 items-center">
            <div>
                <h1 className="text-display-sm font-medium text-primary">{header}</h1>
                {description && <p className="mt-1 text-sm text-tertiary">{description}</p>}
            </div>
            {right && <div className="shrink-0">{right}</div>}
        </header>
    );
}