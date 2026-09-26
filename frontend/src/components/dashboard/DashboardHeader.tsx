import { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { dashboardHeaderStyles } from '../../styles/dashboard/dashboardHeaderStyle';

interface DashboardHeaderProps {
    /** Product name, shown on the light strip above the block. */
    wordmark: string;
    /** "Good morning" and friends, derived from the device clock. */
    greeting: string;
    userName: string;
    /** The line under the name, e.g. which farm and how many are active. */
    contextLine: string;
    /** Sits at the right end of the wordmark strip -- the notification bell. */
    right?: ReactNode;
}

/**
 * The top of the dashboard: a light strip carrying the wordmark, then a filled
 * block with the greeting.
 *
 * Deliberately not a ScreenHeader variant. That component is a fixed-height row
 * with one absolutely centred title between two slots, and every other screen
 * depends on exactly that; this is a full-bleed panel of stacked left-aligned
 * lines, which is a different thing wearing the same name.
 */
export default function DashboardHeader({
    wordmark,
    greeting,
    userName,
    contextLine,
    right,
}: DashboardHeaderProps) {
    return (
        <View>
            <View style={dashboardHeaderStyles.strip}>
                <Text style={dashboardHeaderStyles.wordmark}>{wordmark}</Text>
                {right}
            </View>

            <View style={dashboardHeaderStyles.block}>
                <Text style={dashboardHeaderStyles.greeting}>{greeting},</Text>

                {userName ? (
                    <Text style={dashboardHeaderStyles.name}>{`${userName} \u{1F44B}`}</Text>
                ) : null}

                {contextLine ? (
                    <Text style={dashboardHeaderStyles.context}>{contextLine}</Text>
                ) : null}
            </View>
        </View>
    )
}
