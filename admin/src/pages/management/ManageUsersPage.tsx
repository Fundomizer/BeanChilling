import AppDropDownFilters from "@/components/AppDropDownFilter";
import { AppTable, type AppTableColumn } from "@/components/AppTable";
import PageHeader from "@/components/PageHeader";
import type { BadgeColors } from "@/components/untitled-ui/base/badges/badge-types";
import { Badge } from "@/components/untitled-ui/base/badges/badges";
import AppCardWrapper from "@/components/wrappers/AppCardWrapper";
import { roleOptions } from "@/constants/roles";
import { sampleUsers } from "@/services/sampleData";
import type { roleDropDownOptions } from "@/types/monitoring";
import type { user } from "@/types/user";

import { useMemo, useState } from "react";

export default function ManageUsersPage() {

    const userColumns: AppTableColumn<user>[] = [
        { key: "name", label: "User", render: (user) => `${user.fname} ${user.lname}` },
        { key: "role", label: "Role", render: (user) => user.role },
        {
            key: "status", label: "Status", render: (user) => {
                let color: BadgeColors = "brand"

                switch (user.status) {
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

                return <Badge type="pill-color" color={color} size="lg">{user.status}</Badge>
            }
        },
        { key: "lastActive", label: "Last active", render: (user) => user.lastActive },
    ];

    const [users, setUsers] = useState(sampleUsers);
    const [role, setRole] = useState<roleDropDownOptions>("All");

    const roleFiltered = useMemo(
        () => (role === "All" ? users : users.filter((u) => u.role === role)),
        [role]
    );

    return (
        <div>
            <PageHeader header="Farms" description="Browse registered farms and open a record for full details."></PageHeader>
            <AppCardWrapper>
                <AppTable
                    tableLabel="Manage users"
                    columns={userColumns}
                    items={roleFiltered}
                    getRowKey={(u) => u.id}
                    searchKeys={["fname", "lname", "role"]}
                    searchPlaceholder="Search users..."
                    filters={
                        <AppDropDownFilters
                            label="All roles"
                            items={roleOptions}
                            getItemLabel={(r) => (r === "All" ? "All roles" : r)}
                            selected={role}
                            onChange={setRole}
                        />
                    }
                />
            </AppCardWrapper>
        </div>
    )
}