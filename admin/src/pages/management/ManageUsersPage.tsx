import RefreshIcon from "@/assets/icons/refresh-icon.svg?react";
import AppDropDownFilters from "@/components/AppDropDownFilter";
import { AppTable, type AppTableColumn } from "@/components/AppTable";
import { EmptyTable, ErrorTable, LoadingTable } from "@/components/AppTableStates";
import AddUserModal from "@/components/modals/AddUserModal";
import PageHeader from "@/components/PageHeader";
import type { BadgeColors } from "@/components/untitled-ui/base/badges/badge-types";
import { Badge } from "@/components/untitled-ui/base/badges/badges";
import { Button } from "@/components/untitled-ui/base/buttons/button";
import AppCardWrapper from "@/components/wrappers/AppCardWrapper";
import { DATE_RANGE_OPTIONS, ROLE_OPTIONS, STATUS_OPTIONS } from "@/constants/searchFilterVars";
import { useRoleFilter } from "@/hooks/filters/useRoleFilter";
import { useUsers } from "@/hooks/useUsers";
import type { User } from "@/types/user";
import SuspendIcon from "@/assets/icons/suspend-icon.svg?react"
import { banUser, unbanUser } from "@/services/users_services";
import { DialogTrigger } from "react-aria-components";
import RevertIcon from "@/assets/icons/revert-icon.svg?react"; // TODO idk if this is the right icon
import { AppDialog } from "@/components/modals/AppDialog";
import { useState, type ReactNode } from "react";
import { styles } from "@/components/untitled-ui/base/buttons/button"
import { useDateRangeFilter } from "@/hooks/useDateRangeFilter";
import EditUserModal from "@/components/modals/EditUserModal";
import { describeUserError } from "@/components/modals/userFormError";
import { useStatusUserFilter } from "@/hooks/filters/useStatusUserFilter";

export default function ManageUsersPage() {

    const [editingUser, setEditingUser] = useState<User | null>(null);
    const [actionError, setActionError] = useState<string | null>(null);

    const userColumns: AppTableColumn<User>[] = [
        { key: "id", label: "User ID", render: (user) => `${user.id}` },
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
        { key: "email", label: "Email", render: (user) => user.email.trim() ?? null },
        { key: "contact", label: "Contact Number", render: (user) => user.contact?.trim() ?? null },
        {
            key: "actions", label: "Action", render: (user) => {
                return <div className="flex gap-4">
                    {
                        (user.status == "Active") ? ActionRender({
                            title: "Ban user",
                            label: `Are you sure you want to ban ${user.fname} ${user.lname}?`,
                            confirmHandler: () => handleBanUser(user),
                            icon: <SuspendIcon />,
                            confirmLabel: "Ban user",
                            confirmColor: "primary-destructive",
                        }) : ActionRender({
                            title: "Unban user",
                            label: `Are you sure you want to unban ${user.fname} ${user.lname}?`,
                            confirmHandler: () => handleUnbanUser(user),
                            icon: <RevertIcon className="w-5" />,
                            confirmLabel: "Unban user",
                            confirmColor: "primary",
                        })
                    }
                    <Button color="secondary" size="sm" onPress={() => setEditingUser(user)}>
                        Edit
                    </Button>
                </div>
            }
        }

    ];

    const { users, isLoading, refetch, error } = useUsers()
    const { role, setRole, filtered: roleFiltered } = useRoleFilter<User>(users, (u) => u.role);
    const { status, setStatus, filtered: statusFiltered } = useStatusUserFilter<User>(roleFiltered, (u) => u.status);
    const { dateRange, setDateRange, filtered } = useDateRangeFilter(statusFiltered, (u) => u.dateCreated);
    async function runUserAction(action: () => Promise<unknown>, failureText: string) {
        setActionError(null);
        try {
            await action();
            refetch();
        } catch (err) {
            setActionError(describeUserError(err, failureText));
        }
    }

    function handleBanUser(user: User) {
        return runUserAction(() => banUser(parseInt(user.id)), "ban the user");
    }

    function handleUnbanUser(user: User) {
        return runUserAction(() => unbanUser(parseInt(user.id)), "unban the user");
    }

    return (
        <>
            <EditUserModal user={editingUser} onClose={() => setEditingUser(null)} onUpdated={refetch} />
            <PageHeader
                header="Manage users"
                description="Add, edit, and manage access across your organization."
                right={
                    <div className="flex gap-1">
                        <Button iconLeading={<RefreshIcon className="size-5"></RefreshIcon>}
                            color="secondary"
                            onPress={refetch}
                        >Refresh</Button>
                        <AddUserModal></AddUserModal>
                    </div>
                }>
            </PageHeader>

            {
                error ? (
                    <AppCardWrapper>
                        <ErrorTable message={error} onPress={refetch}></ErrorTable>
                    </AppCardWrapper>
                ) : isLoading ? ( // ternary operator inside another ternary operator
                    <AppCardWrapper>
                        <LoadingTable></LoadingTable>
                    </AppCardWrapper>
                ) : users.length > 0 ? (
                    <AppCardWrapper>
                        <AppTable
                            tableLabel="Manage users"
                            columns={userColumns}
                            items={filtered}
                            getRowKey={(u) => u.id}
                            searchKeys={["fname", "lname", "role", "id"]}
                            searchPlaceholder="Search users..."
                            filters={
                                <>
                                    <AppDropDownFilters
                                        label="All roles"
                                        items={ROLE_OPTIONS}
                                        getItemLabel={(r) => (r === "All" ? "All roles" : r)}
                                        selected={role}
                                        onChange={setRole}
                                    />
                                    <AppDropDownFilters
                                        label="Date"
                                        items={DATE_RANGE_OPTIONS}
                                        getItemLabel={(o) => o.label}
                                        getItemKey={(o) => o.value}
                                        selected={dateRange}
                                        onChange={setDateRange}
                                    />
                                    <AppDropDownFilters
                                        label="All statuses"
                                        items={STATUS_OPTIONS}
                                        getItemLabel={(s) => (s === "All" ? "All statuses" : s)}
                                        selected={status}
                                        onChange={setStatus}
                                    />
                                </>
                            }
                        />
                    </AppCardWrapper>
                ) : (
                    <AppCardWrapper>
                        <EmptyTable></EmptyTable>
                    </AppCardWrapper>
                )
            }
        </>
    )
}

interface ActionRenderProps {
    label: string;
    confirmHandler: () => void | Promise<void>;
    icon: ReactNode;
    title?: string;
    confirmLabel?: string;
    cancelLabel?: string;
    confirmColor?: keyof typeof styles.colors;
}

function ActionRender({
    label,
    confirmHandler,
    icon,
    title = "Confirm action",
    confirmLabel = "Confirm",
    cancelLabel = "Cancel",
    confirmColor = "primary",
}: ActionRenderProps) {
    return (
        <DialogTrigger>
            <Button color="secondary" aria-label={title}>
                {icon}
            </Button>

            <AppDialog title={title}>
                <p className="mb-6 text-sm leading-6 text-secondary">
                    {label}
                </p>

                <div className="flex justify-end gap-3">
                    <Button color="secondary" slot="close">
                        {cancelLabel}
                    </Button>

                    <Button
                        color={confirmColor}
                        slot="close"
                        onPress={confirmHandler}
                    >
                        {confirmLabel}
                    </Button>
                </div>
            </AppDialog>
        </DialogTrigger>
    );
}