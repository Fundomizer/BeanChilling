import AppDropDownFilters from "@/components/AppDropDownFilter";
import { AppTable, type AppTableColumn } from "@/components/AppTable";
import PageHeader from "@/components/PageHeader";
import type { BadgeColors } from "@/components/untitled-ui/base/badges/badge-types";
import { Badge } from "@/components/untitled-ui/base/badges/badges";
import { Button } from "@/components/untitled-ui/base/buttons/button";
import AppCardWrapper from "@/components/wrappers/AppCardWrapper";
import { roleOptions } from "@/constants/searchFilterVars";
import { useRoleFilter } from "@/hooks/filters/useRoleFilter";
import { useUsers } from "@/hooks/useUsers";
import type { User } from "@/types/user";
import RefreshIcon from "@/assets/icons/refresh-icon.svg?react"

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
                }

                return <Badge type="pill-color" color={color} size="lg">{user.status}</Badge>
            }
        },
        { key: "lastActive", label: "Date Created", render: (user) => user.dateCreated },
    ];

    const { users, isLoading, refetch, error } = useUsers()
    const { role, setRole, filtered } = useRoleFilter<User>(users, (u) => u.role);

    return (
        <div>
            <PageHeader
                header="Manage users"
                description="Add, edit, and manage access across your organization."
                right={
                    <div className="flex gap-1">
                        <Button iconLeading={<RefreshIcon className="size-5"></RefreshIcon>}
                            color="secondary"
                            onPress={refetch}
                        >Refresh</Button>
                        <Button className="bg-[var(--secondary-accent-color)] hover:bg-[var(--main-accent-color)]" color="primary">Add User</Button>
                    </div>
                }>
            </PageHeader>

            {
                error ? (
                    <AppCardWrapper>
                        <p role="alert">{error}</p>
                        <Button onPress={refetch}>Try again</Button>
                    </AppCardWrapper>
                ) : isLoading ? ( // ternary operator inside another ternary operator
                    <AppCardWrapper className="px-2 py-2"><p>Loading users...</p></AppCardWrapper>
                ) : (
                    <AppCardWrapper>
                        <AppTable
                            tableLabel="Manage users"
                            columns={userColumns}
                            items={filtered}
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
                )
            }
        </div>
    )
}