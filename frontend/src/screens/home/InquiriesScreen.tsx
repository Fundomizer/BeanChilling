import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import AsyncState from '../../components/common/AsyncState';
import ScreenHeader from '../../components/common/ScreenHeader';
import { useBottomSafeSpace } from '../../hooks/useBottomSafeSpace';
import { useResource } from '../../hooks/useResource';
import { deleteInquiry, getInquiries, Inquiry, markInquiryRead } from '../../services/inquiries/inquiries';
import { confirmDestructive } from '../../utils/confirmDestructive';
import { formatRelativeTime } from '../../utils/formatRelativeTime';
import { roasterStyles } from '../../styles/roaster/roasterStyles';
import { inquiriesStyles as styles } from '../../styles/home/inquiriesStyle';
import { COLORS } from '../../styles/theme';

/**
 * Messages roasters sent from the farms' pages (Profile > Inquiries), newest
 * first. Tapping one opens it, which marks it read. Replying happens outside
 * the app, by the email or phone number the roaster left.
 */
export default function InquiriesScreen() {
    const navigation = useNavigation()
    const { data, setData, loading, error, reload } = useResource(getInquiries, 'Could not load inquiries')
    const bottomSpace = useBottomSafeSpace()
    const [open, setOpen] = useState<string | null>(null)

    function toggle(inquiry: Inquiry) {
        setOpen((current) => (current === inquiry.id ? null : inquiry.id))
        if (inquiry.read) return
        setData((list) => list?.map((item) => (item.id === inquiry.id ? { ...item, read: true } : item)) ?? null)
        markInquiryRead(inquiry.id).catch(() => undefined)
    }

    async function remove(inquiry: Inquiry) {
        const confirmed = await confirmDestructive({
            title: `Delete the message from ${inquiry.name}?`,
            message: 'It is removed for good. Save their contact details first if you still need them.',
            confirmLabel: 'Delete message',
        })
        if (!confirmed) return
        setData((list) => list?.filter((item) => item.id !== inquiry.id) ?? null)
        deleteInquiry(inquiry.id).catch(() => reload())
    }

    return (
        <View style={roasterStyles.screen}>
            <ScreenHeader title="Inquiries" left="back" variant="appBar" onLeftPress={() => navigation.goBack()} />
            <AsyncState loading={loading} error={error} onRetry={reload} hasData={Boolean(data)}>
                <ScrollView contentContainerStyle={[styles.body, { paddingBottom: 16 + bottomSpace }]}>
                    {(data ?? []).length === 0 ? (
                        <View style={[roasterStyles.card, styles.empty]}>
                            <MaterialDesignIcons name="email-outline" size={32} color={COLORS.rdTextSecondary} />
                            <Text style={roasterStyles.titleSmall}>No inquiries yet</Text>
                            <Text style={[roasterStyles.bodySecondary, styles.center]}>
                                Roasters can write to you from your farm's page. Their messages show up here.
                            </Text>
                        </View>
                    ) : (
                        <View style={roasterStyles.card}>
                            {(data ?? []).map((inquiry, index) => {
                                const expanded = open === inquiry.id
                                return (
                                    <View key={inquiry.id} style={index > 0 && roasterStyles.factRowRule}>
                                        <Pressable
                                            onPress={() => toggle(inquiry)}
                                            accessibilityRole="button"
                                            accessibilityState={{ expanded }}
                                            style={({ pressed }) => [styles.row, pressed && styles.pressed]}
                                        >
                                            <View style={[styles.dot, inquiry.read && styles.dotRead]} />
                                            <View style={styles.text}>
                                                <Text style={[roasterStyles.titleSmall, !inquiry.read && styles.unread]}>
                                                    {inquiry.name}
                                                </Text>
                                                <Text style={roasterStyles.bodySecondary} numberOfLines={expanded ? undefined : 2}>
                                                    {inquiry.message}
                                                </Text>
                                                <Text style={styles.meta}>
                                                    {`${inquiry.farmName} · ${formatRelativeTime(inquiry.createdAt)}`}
                                                </Text>
                                            </View>
                                        </Pressable>
                                        {expanded && (
                                            <View style={styles.details}>
                                                <Text style={styles.contactLabel}>Reply to</Text>
                                                <Text selectable style={styles.contact}>{inquiry.contact}</Text>
                                                <Pressable
                                                    onPress={() => remove(inquiry)}
                                                    accessibilityRole="button"
                                                    style={styles.delete}
                                                >
                                                    <MaterialDesignIcons name="trash-can-outline" size={20} color={COLORS.dangerInk} />
                                                    <Text style={styles.deleteLabel}>Delete message</Text>
                                                </Pressable>
                                            </View>
                                        )}
                                    </View>
                                )
                            })}
                        </View>
                    )}
                </ScrollView>
            </AsyncState>
        </View>
    )
}
