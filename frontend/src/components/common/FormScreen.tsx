import { ReactNode } from 'react';
import { ScrollView, Text, View } from 'react-native';
import ScreenHeader from './ScreenHeader';
import AsyncState from './AsyncState';
import { formScreenStyles } from '../../styles/common/formScreenStyle';
import { useBottomSafeSpace } from '../../hooks/useBottomSafeSpace';

interface FormScreenProps {
    title: string;
    onBack: () => void;
    loading?: boolean;
    error?: string | null;
    onRetry?: () => void;
    hasData?: boolean;
    /** Why the last save failed. Shown under the fields so the form (and what was typed) stays. */
    saveError?: string | null;
    /** The labelled fields. */
    children: ReactNode;
    /**
     * Buttons pinned under the fields. Add Farm has one, Edit Farm has delete
     * and save.
     */
    actions?: ReactNode;
}

/**
 * The form shape shared by Edit Information, Add and Edit Farm, and the
 * harvesting record forms: a back header, scrolling fields, then the buttons.
 */
export default function FormScreen({
    title,
    onBack,
    loading = false,
    error = null,
    onRetry,
    hasData = true,
    saveError = null,
    children,
    actions,
}: FormScreenProps) {
    // Keeps the Save button clear of the phone's navigation bar once scrolled to the end
    const bottomSpace = useBottomSafeSpace()
    
    return (
        <View style={formScreenStyles.root}>
            <ScreenHeader title={title} left="back" variant="appBar" onLeftPress={onBack} />

            <AsyncState loading={loading} error={error} onRetry={onRetry} hasData={hasData}>
                <ScrollView
                    contentContainerStyle={[
                        formScreenStyles.content,
                        { paddingBottom: formScreenStyles.content.paddingBottom + bottomSpace },
                    ]}
                    keyboardShouldPersistTaps="handled"
                >
                    {children}

                    {saveError && <Text style={formScreenStyles.saveError}>{saveError}</Text>}

                    {actions && <View style={formScreenStyles.actions}>{actions}</View>}
                </ScrollView>
            </AsyncState>
        </View>
    )
}
