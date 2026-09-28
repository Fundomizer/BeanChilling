import type { ReactNode } from "react";
import { MobileNavigationHeader } from "../base-components/mobile-header";
import { NavItemBase } from "../base-components/nav-item";
import type { NavItemType } from "../config";

interface SidebarNavigationSectionsSubheadingsProps {
    /** URL of the currently active item. */
    activeUrl?: string;
    /** List of items to display. */
    items: Array<{ label: string; items: NavItemType[]; icon?: ReactNode }>;
    /** False by default. Pass in a React component for it to display at the bottom side of the sidebar */
    accountCard?: ReactNode | false;
    logo?: ReactNode
}

export const SidebarNavigationSectionsSubheadings = ({ logo, activeUrl = "/", items, accountCard = false }: SidebarNavigationSectionsSubheadingsProps) => {

    const content = (
        <aside className="app-sidebar">
            {logo &&
                <div className="sidebar-logo-wrapper">
                    {logo}
                </div>
            }
            <hr></hr>
            <ul className="group-wrapper">
                {items.map((group) => (
                    <li key={group.label}>
                        <div className="group-label-container">
                            <p>{group.label}</p>
                        </div>
                        <ul className="group-container">
                            {group.items.map((item) => (
                                <li key={item.label} className="group-item">
                                    <NavItemBase icon={item.icon} href={item.href} badge={item.badge} type="link" current={item.href === activeUrl}>
                                        {item.label}
                                    </NavItemBase>
                                </li>
                            ))}
                        </ul>
                    </li>
                ))}
            </ul>
            <hr></hr>
            {accountCard !== false &&
                (< div className="sidebar-account-card">
                    {accountCard}
                </div>)
            }
        </aside >
    );

    return (
        <>
            {/* Mobile header navigation. For mobile compatibility */}
            <MobileNavigationHeader>{content}</MobileNavigationHeader>

            {/* Desktop sidebar navigation */}
            <div>{content}</div>
        </>
    );
};

