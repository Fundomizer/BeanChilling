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
    footer?: ReactNode;
    logo?: ReactNode;
    collapsed?: boolean;
}

export const SidebarNavigationSectionsSubheadings = ({ logo, activeUrl = "/", items, footer, collapsed = false }: SidebarNavigationSectionsSubheadingsProps) => {

    const content = (
        <aside className={`app-sidebar ${collapsed ? "sidebar-collapsed" : ""}`}>
            {logo &&
                <div className="sidebar-logo-wrapper">
                    {logo}
                </div>
            }
            <hr></hr>
            <ul className="group-wrapper">
                {items.map((group) => (
                    <li key={group.label}>
                        <div className={`group-label-container ${collapsed ? "side-bar-text-collapsed" : ""}`}>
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
            {footer &&
                (< div className="sidebar-footer-wrapper">
                    {footer}
                </div>)
            }
        </aside >
    );

    return (
        <>
            {/* Mobile header navigation. For mobile compatibility disabled for now given we're limiting to pc usage only*/}
            {/* <MobileNavigationHeader>{content}</MobileNavigationHeader> */}

            {/* Desktop sidebar navigation */}
            <div>{content}</div>
        </>
    );
};

