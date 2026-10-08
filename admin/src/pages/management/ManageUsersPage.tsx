import AppDropDownFilters from "@/components/AppDropDownFilter";
import { AppTable, type AppTableColumn } from "@/components/AppTable";
import PageHeader from "@/components/PageHeader";
import type { BadgeColors } from "@/components/untitled-ui/base/badges/badge-types";
import { Badge } from "@/components/untitled-ui/base/badges/badges";
import { Button } from "@/components/untitled-ui/base/buttons/button";
import AppCardWrapper from "@/components/wrappers/AppCardWrapper";
import { roleOptions } from "@/constants/searchFilterVars";
import { useRoleFilter } from "@/hooks/filters/useRoleFilter";
import { sampleUsers } from "@/services/sampleData";
import type { User } from "@/types/user";

import { useState } from "react";

export default function ManageUsersPage() {

    const userColumns: AppTableColumn<User>[] = [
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
    const { role, setRole, filtered: roleFiltered } = useRoleFilter<User>(users, (u) => u.role);

    return (
        <div>
            <PageHeader header="Manage users" description="Add, edit, and manage access across your organization." right={<Button color="secondary">Add User</Button>}></PageHeader>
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