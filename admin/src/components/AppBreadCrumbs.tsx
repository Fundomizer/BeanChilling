// components/ui/breadcrumbs.tsx
import { Breadcrumbs as AriaBreadcrumbs, Breadcrumb, Link } from "react-aria-components";

interface Crumb {
    label: string;
    href?: string;
}

export default function AppBreadCrumbs({ items }: { items: Crumb[] }) {
    return (
        <AriaBreadcrumbs className="flex items-center gap-2 text-base">
            {items.map((item) => (
                <Breadcrumb
                    key={item.label}
                >
                    <Link
                        href={item.href}
                    >
                        {item.label}
                    </Link>
                </Breadcrumb>
            ))}
        </AriaBreadcrumbs>
    );
}