import { Avatar } from "./untitled-ui/base/avatar/avatar";

type AppAccountCardProps = {
    username: string;
    accountRole: string;
}

export default function AppAccountCard({ username, accountRole, ...props }: AppAccountCardProps) {
    return (
        <div className="flex gap-4 justify-center">
            <Avatar size="md" {...props}></Avatar>
            <div>
                <p className="username text-sm font-medium text-gray-900">{username}</p>
                <p className="account-role text-xs text-gray-500">{accountRole}</p>
            </div>
        </div>
    )
}