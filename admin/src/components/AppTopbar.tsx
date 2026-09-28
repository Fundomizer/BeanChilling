import { useMatches } from "react-router-dom";
import AppBreadCrumbs from "./AppBreadCrumbs";

type CrumbHandle = { crumb?: string };

export default function AppTopBar() {
    const match = useMatches();
    const crumbs = match.filter((m) => (m.handle as CrumbHandle | undefined)?.crumb)

    const items = crumbs.map((m, i) => ({
        label: (m.handle as CrumbHandle).crumb!,
        href: i === crumbs.length - 1 ? undefined : m.pathname, // last crumb = current page, no link
    }));

    return (
        <div className="flex">
            <AppBreadCrumbs items={items}></AppBreadCrumbs>
        </div>
    )
}