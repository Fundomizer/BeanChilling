import { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { dashboardHeaderStyles } from '../../styles/dashboard/dashboardHeaderStyle';

interface DashboardHeaderProps {
    /** Product name shown small above the greeting. */
    wordmark: string;
    /** "Good morning" and friends, derived from the device clock. */
    greeting: string;
    userName: string;
    /** The line under the greeting, e.g. which farm and how many are active. */
    contextLine: string;
    /** Trailing control on the wordmark line, e.g. the notification bell. */
    right?: ReactNode;
}

/**
 * The filled block at the top of the dashboard.
 *
 * Deliberately not a ScreenHeader variant: that component is a fixed-height row
 * with one absolutely centred title between two slots, and every other screen
 * depends on exactly that. This is a full-bleed panel with three stacked
 * left-aligned lines, which is a different thing wearing the same name.
 */
export default function DashboardHeader({
    wordmark,
    greeting,
    userName,
    contextLine,
    right,
}: DashboardHeaderProps) {
    return (
        <View style={dashboardHeaderStyles.block}>
            <View style={dashboardHeaderStyles.topRow}>
                <Text style={dashboardHeaderStyles.wordmark}>{wordmark}</Text>
                {right}
            </View>

            <Text style={dashboardHeaderStyles.greeting}>
                {userName ? `${greeting}, ${userName}` : greeting}
            </Text>

            {contextLine ? (
                <Text style={dashboardHeaderStyles.context}>{contextLine}</Text>
            ) : null}
        </View>
    )
}
