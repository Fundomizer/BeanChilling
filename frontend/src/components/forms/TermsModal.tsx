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

interface TermsModalProps {
    visible: boolean;
    onAgree: () => void;
    onDecline: () => void;
}

// Draft wording -- have it reviewed before release.
const TERMS_SECTIONS = [
    {
        heading: '1. Acceptance of terms',
        body: 'By creating an account you agree to these Terms and Policies. If you do not agree, please do not create an account.',
    },
    {
        heading: '2. Your account',
        body: 'You are responsible for keeping your login details secure and for everything done through your account. Please provide accurate information when signing up.',
    },
    {
        heading: '3. Farms are public',
        body: 'If you are a farmer and you create a farm, that farm becomes accessible to the public, including roasters and other guests using the app. This includes the farm name, address, map location, tree counts, coffee tree markers and the owner name. Contact details such as an email address or phone number are shown only if you add them. Do not add a farm if you are not comfortable with this information being visible.',
    },
    {
        heading: '4. Location and photos',
        body: 'The app may use your device location to place farms and coffee trees on the map, and may process leaf photos you scan to classify the coffee variety. Only tag locations and upload photos that you have the right to share.',
    },
    {
        heading: '5. Accuracy of information',
        body: 'Leaf classification results and tree health indicators are estimates and should not replace professional agronomic advice. You are responsible for keeping your farm details accurate and up to date.',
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
            <Text style={styles.title}>Terms and Policies</Text>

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
                    I Agree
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
        backgroundColor: 'rgba(20, 24, 20, 0.6)',
    },
    sheet: {
        maxHeight: '80%',
        backgroundColor: '#FBF8F2',
        borderRadius: 20,
        padding: 20,
    },
    title: {
        fontSize: 20,
        fontWeight: '700',
        color: '#2E2B26',
        marginBottom: 12,
    },
    scroll: {
        flexGrow: 0,
    },
    section: {
        marginBottom: 16,
    },
    heading: {
        fontSize: 14,
        fontWeight: '700',
        color: '#2E2B26',
        marginBottom: 4,
    },
    body: {
        fontSize: 13,
        lineHeight: 20,
        color: '#5E5A50',
    },
    hint: {
        fontSize: 12,
        color: '#8A8578',
        textAlign: 'center',
        marginTop: 8,
        marginBottom: 12,
    },
    actions: {
        flexDirection: 'row',
        gap: 10,
    },
    declineButton: {
        flex: 1,
        borderRadius: 24,
        borderColor: '#DDD6C4',
    },
    declineLabel: {
        color: '#2E2B26',
        fontWeight: '600',
    },
    agreeButton: {
        flex: 1,
        borderRadius: 24,
        backgroundColor: '#3C5A45',
    },
    agreeButtonDisabled: {
        flex: 1,
        borderRadius: 24,
        backgroundColor: '#C9C3B3',
    },
    agreeLabel: {
        color: '#FFFFFF',
        fontWeight: '700',
    },
});