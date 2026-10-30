import { ReactNode } from 'react';
import { Text, View } from 'react-native';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import { formFieldStyles } from '../../styles/common/formFieldStyle';
import { COLORS } from '../../styles/theme';

interface FormFieldProps {
    label: string;
    /** Marks the label, so the user knows before they try to save. */
    required?: boolean;
    /** Shown under the control once a save has been attempted. */
    error?: string | null;
    /** A second line under the label saying what the field expects. */
    hint?: string;
    /** A line under the control, such as where a prefilled value came from. */
    helper?: string;
    children: ReactNode;
}

/**
 * A labelled form control.
 *
 * The designs put a label above every input on the edit, add-farm, records and
 * change-password screens, so the pairing lives here rather than in each one.
 */
export default function FormField({ label, required, error, hint, helper, children }: FormFieldProps) {
    return (
        <View style={formFieldStyles.field}>
            {label ? (
                <Text style={formFieldStyles.label}>
                    {label}
                    {required && <Text style={formFieldStyles.requiredMark}>{'  Required'}</Text>}
                </Text>
            ) : null}

            {hint && <Text style={formFieldStyles.hint}>{hint}</Text>}

            {children}

            {helper && !error && <Text style={formFieldStyles.helper}>{helper}</Text>}

            {error && (
                <View style={formFieldStyles.errorRow}>
                    <MaterialDesignIcons name="alert-circle-outline" size={20} color={COLORS.dangerInk} />
                    <Text style={formFieldStyles.error}>{error}</Text>
                </View>
            )}
        </View>
    );
}
