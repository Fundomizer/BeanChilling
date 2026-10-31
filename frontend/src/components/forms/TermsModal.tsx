import { useState } from 'react';
import {
    LayoutChangeEvent,
    Modal,
    NativeScrollEvent,
    NativeSyntheticEvent,
    ScrollView,
    StyleSheet,
    View,
} from 'react-native';
import { Button, Text } from 'react-native-paper';
import { COLORS, TEXT_STYLES } from '../../styles/theme';

interface TermsModalProps {
    visible: boolean;
    onAgree: () => void;
    onDecline: () => void;
}

// Draft wording -- have it reviewed before release.
const TERMS_SECTIONS = [
    {
        heading: '1. Acceptance of terms',
        body: 'By creating an account you agree to these terms. If you do not agree, do not create an account.',
    },
    {
        heading: '2. Your account',
        body: 'You are responsible for keeping your login details secure and for everything done through your account. Give accurate information when signing up.',
    },
    {
        heading: '3. Farms are public',
        body: 'A farm you add can be seen by anyone who opens the app, including coffee roasters, without an account. This includes the farm name, address, map location and boundary, trees with their photos, harvest records and estimates, and your name. Your email and phone number are shown too, unless you turn this off in Profile > Edit information. Roasters contact you by these details; there are no messages in the app. Do not add a farm if you are not comfortable with this.',
    },
    {
        heading: '4. Location and photos',
        body: 'The app may use your device location to place farms and coffee trees on the map, and may process leaf photos you scan to classify the coffee variety. Only tag locations and upload photos that you have the right to share.',
    },
    {
        heading: '5. Accuracy of information',
        body: 'Variety suggestions from leaf photos and harvest estimates can be wrong and do not replace professional agronomic advice. You are responsible for keeping your farm details accurate and up to date.',
    },
    {
        heading: '6. Changes to these terms',
        body: 'We may update these terms from time to time. Continued use of the app after an update means you accept the revised terms.',
    },
];

// How close to the bottom (in px) counts as having reached the end
const END_THRESHOLD = 24;

function TermsSheet({ onAgree, onDecline }: Omit<TermsModalProps, 'visible'>) {
    const [reachedEnd, setReachedEnd] = useState(false);
    const [viewHeight, setViewHeight] = useState(0);

    function handleLayout(event: LayoutChangeEvent) {
        setViewHeight(event.nativeEvent.layout.height);
    }

    // Covers the case where the text is short enough that nothing needs scrolling
    function handleContentSizeChange(_width: number, contentHeight: number) {
        if (viewHeight > 0 && contentHeight <= viewHeight + 1) setReachedEnd(true);
    }

    function handleScroll(event: NativeSyntheticEvent<NativeScrollEvent>) {
        const { layoutMeasurement, contentOffset, contentSize } = event.nativeEvent;
        if (layoutMeasurement.height + contentOffset.y >= contentSize.height - END_THRESHOLD) {
            setReachedEnd(true);
        }
    }

    return (
        <View style={styles.sheet}>
            <Text style={styles.title}>Terms and Privacy Policy</Text>

            <ScrollView
                style={styles.scroll}
                onLayout={handleLayout}
                onContentSizeChange={handleContentSizeChange}
                onScroll={handleScroll}
                scrollEventThrottle={16}
            >
                {TERMS_SECTIONS.map((section) => (
                    <View key={section.heading} style={styles.section}>
                        <Text style={styles.heading}>{section.heading}</Text>
                        <Text style={styles.body}>{section.body}</Text>
                    </View>
                ))}
            </ScrollView>

            <Text style={styles.hint}>
                {reachedEnd ? 'Thanks for reading.' : 'Scroll to the bottom to continue.'}
            </Text>

            <View style={styles.actions}>
                <Button
                    mode="outlined"
                    onPress={onDecline}
                    style={styles.declineButton}
                    labelStyle={styles.declineLabel}
                >
                    Decline
                </Button>
                <Button
                    mode="contained"
                    onPress={onAgree}
                    disabled={!reachedEnd}
                    style={reachedEnd ? styles.agreeButton : styles.agreeButtonDisabled}
                    labelStyle={styles.agreeLabel}
                >
                    I agree
                </Button>
            </View>
        </View>
    );
}

export default function TermsModal({ visible, onAgree, onDecline }: TermsModalProps) {
    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            onRequestClose={onDecline}
        >
            <View style={styles.backdrop}>
                {/* Mounted only while open, so the scroll progress resets every time */}
                {visible && <TermsSheet onAgree={onAgree} onDecline={onDecline} />}
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    backdrop: {
        flex: 1,
        justifyContent: 'center',
        paddingHorizontal: 20,
        backgroundColor: 'rgba(31, 26, 23, 0.4)',
    },
    sheet: {
        maxHeight: '80%',
        backgroundColor: COLORS.rdContainerHigh,
        borderRadius: 28,
        padding: 24,
    },
    title: {
        ...TEXT_STYLES.titleLarge,
        color: COLORS.rdText,
        marginBottom: 12,
    },
    scroll: {
        flexGrow: 0,
    },
    section: {
        marginBottom: 12,
    },
    heading: {
        ...TEXT_STYLES.labelMedium,
        color: COLORS.rdText,
    },
    body: {
        ...TEXT_STYLES.body,
        color: COLORS.rdTextSecondary,
    },
    hint: {
        ...TEXT_STYLES.labelSmall,
        color: COLORS.rdTextSecondary,
        marginTop: 8,
        marginBottom: 12,
    },
    actions: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        gap: 8,
    },
    declineButton: {
        borderRadius: 24,
        borderWidth: 0,
    },
    declineLabel: {
        ...TEXT_STYLES.labelLarge,
        color: COLORS.rdOnPrimaryContainer,
    },
    agreeButton: {
        borderRadius: 24,
        backgroundColor: COLORS.rdPrimary,
    },
    agreeButtonDisabled: {
        borderRadius: 24,
        backgroundColor: 'rgba(139, 94, 60, 0.45)',
    },
    agreeLabel: {
        ...TEXT_STYLES.labelLarge,
        color: COLORS.rdOnPrimary,
    },
});
