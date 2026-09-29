import { useMatches } from "react-router-dom";
import AppBreadCrumbs from "./AppBreadCrumbs";
import AppAccountCard from "./AppAccountCard";
import { useState } from "react";
import "@/styles/topbar.css"

type CrumbHandle = { crumb?: string };

export default function AppTopBar() {
    const match = useMatches();
    const crumbs = match.filter((m) => (m.handle as CrumbHandle | undefined)?.crumb)

    // TODO Use a proper way to retrieve authentication information later on
    const [username, setUsername] = useState("Kuf Reginna")
    const [accountRole, setAccountRole] = useState("Administrator")

    const items = crumbs.map((m, i) => ({
        label: (m.handle as CrumbHandle).crumb!,
        href: i === crumbs.length - 1 ? undefined : m.pathname, // last crumb = current page, no link
    }));

    return (
        <div className="top-bar">
            <div className="breadcrumbs-container">
                <AppBreadCrumbs items={items}></AppBreadCrumbs>
            </div>
            <div className="right">
                <div className="account-card-container">
                    <AppAccountCard username={username} accountRole={accountRole}></AppAccountCard>
                </div>
            </div>
        </div>
    )
}