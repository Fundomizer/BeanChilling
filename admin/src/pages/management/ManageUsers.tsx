import { AppTable, type AppTableColumn } from "@/components/AppTable";
import type { BadgeColors } from "@/components/untitled-ui/base/badges/badge-types";
import { Badge } from "@/components/untitled-ui/base/badges/badges";
import { sampleUsers } from "@/services/sampleData";
import type { user } from "@/types/user";

import { useState } from "react";

export default function ManageUsersPage() {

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