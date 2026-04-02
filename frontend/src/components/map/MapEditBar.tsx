import { Button, StyleSheet, View } from "react-native"
import { SPACING } from "../../styles/theme"

type MapEditBarProps = {
    /**
     * Call back function fired when the "Annotate" button is pressed.
     * Use this to enable or disable "Annotate mode" in the map.
     */
    onToggleAnnotate: () => void,
}

/**
 * 
 * @param MapEditBarProps The prop object
 * @param onToggleAnnotate Callback function to enable or disable "Annotate mode".
 * 
  * ## Usage
 * ```tsx
 * <MapEditBar onToggleAnnotate={() => setAnnotateMode(!annotateMode)} />
 * ```
 *
 * ## Extending the Edit Bar
 * - The component is designed as a container for editing tools.
 * - To add new tools (e.g., "Save", "Undo", "Redo"), place additional
 *   buttons or icons inside the component’s JSX.
 * - Each new tool should have its own callback prop defined in
 *   `MapEditBarProps` (e.g., `onSave`, `onUndo`).
 * - Keep the toolbar layout consistent by using the same styling
 *   pattern (e.g., `TouchableOpacity` with icon + label).
 *
 * Example of adding a Save button:
 * ```tsx
 * type MapEditBarProps = {
 *   onToggleAnnotate: () => void;
 *   onSave?: () => void;
 * };
 *
 * export default function MapEditBar({ onToggleAnnotate, onSave }: MapEditBarProps) {
 *   return (
 *     <View style={styles.bar}>
 *       <Button title="Annotate" onPress={onToggleAnnotate} />
 *       {onSave && <Button title="Save" onPress={onSave} />}
 *     </View>
 *   );
 * }
 * ```
 */
export default function MapEditBar({ onToggleAnnotate }: MapEditBarProps) {
    return (
        <View style={container.parent}>
            <Button title="Annotate" onPress={onToggleAnnotate}></Button>
            {/* Add other editing stuff here*/}
        </View>
    )
}

const container = StyleSheet.create({
    parent: {
        gap: SPACING.container.elementSpacing
    }
})