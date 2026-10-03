import { AppTable, type AppTableColumn } from "@/components/AppTable";
import type { BadgeColors } from "@/components/untitled-ui/base/badges/badge-types";
import { Badge } from "@/components/untitled-ui/base/badges/badges";
import type { user } from "@/types/user";

import { useState } from "react";

export default function ManageUsersPage() {

    const sampleUsers: user[] = [
        {
            id: "usr_1",
            fname: "Amara",
            lname: "Okafor",
            role: "Farmer",
            status: "Active",
            lastActive: "2 min ago",
        },
        {
            id: "usr_2",
            fname: "Mateo",
            lname: "Silva",
            role: "Roaster",
            status: "Active",
            lastActive: "18 min ago",
        },
        {
            id: "usr_3",
            fname: "Hannah",
            lname: "Lee",
            role: "Farmer",
            status: "Active",
            lastActive: "1 hr ago",
        },
        {
            id: "usr_4",
            fname: "David",
            lname: "Kamau",
            role: "Farmer",
            status: "Suspended",
            lastActive: "12 days ago",
        },
        {
            id: "usr_5",
            fname: "Sofia",
            lname: "Reyes",
            role: "Roaster",
            status: "Inactive",
            lastActive: "34 days ago",
        },
    ];

    const userColumns: AppTableColumn<user>[] = [
        { key: "name", label: "User", render: (u) => `${u.fname} ${u.lname}` },
        { key: "role", label: "Role", render: (u) => u.role },
        {
            key: "status", label: "Status", render: (u) => {
                let color: BadgeColors = "brand"

                switch (u.status) {
                    case "Active":
                        color = "success"
                        break;
                    case "Suspended":
                        color = "error"
                        break;
                    case "Inactive":
                        color = "warning"
                        break;
                }

                return <Badge type="pill-color" color={color} size="lg">{u.status}</Badge>
            }
        },
        { key: "lastActive", label: "Last active", render: (u) => u.lastActive },
    ];

    const [users, setUsers] = useState(sampleUsers);

    return (
        <div>
            <header>
                <div>
                    <h1>Manage users</h1>
                    <p>Add, edit, and manage access across your organization.</p>
                </div>
                <button>Add user</button>
            </header>
            <div>
                <AppTable tableLabel="Manage users" columns={userColumns} items={users} getRowKey={(u) => u.id} />
            </div>
        </div>
    )
}