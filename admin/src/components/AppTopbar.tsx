import { useMatches, useNavigate } from "react-router-dom";
import AppBreadCrumbs from "./AppBreadCrumbs";
import AppAccountCard from "./AppAccountCard";
import { useState } from "react";
import "@/styles/topbar.css"
import { Button as AriaButton } from "react-aria-components";
import LogOutIcon from "@/assets/icons/log-out-icon.svg?react"
import { logoutAdmin } from "@/services/auth_services";
import { loadSession } from "@/services/session_services";


type CrumbHandle = { crumb?: string };

export default function AppTopBar() {
    const navigate = useNavigate();
    const match = useMatches();
    const crumbs = match.filter((m) => (m.handle as CrumbHandle | undefined)?.crumb)

    const userInfo = loadSession()?.user
    const [username, setUsername] = useState(`${userInfo?.first_name} ${userInfo?.last_name}`)
    const [accountRole, setAccountRole] = useState("Administrator")// Just leaving this as is for now. Modify it later on when admin access levels are added in

    const items = crumbs.map((m, i) => ({
        label: (m.handle as CrumbHandle).crumb!,
        href: i === crumbs.length - 1 ? undefined : m.pathname, // last crumb = current page, no link
    }));

    function handleLogout() {
        logoutAdmin(navigate)
    }

    return (
        <div className="top-bar">
            <div className="breadcrumbs-container">
                <AppBreadCrumbs items={items}></AppBreadCrumbs>
            </div>
            <div className="right">
                <div className="account-card-container">
                    <AppAccountCard username={username} accountRole={accountRole}></AppAccountCard>
                    <AriaButton onPress={handleLogout}>
                        <LogOutIcon />
                        Log Out
                    </AriaButton>
                </div>
            </div>
        </div>
    )
}