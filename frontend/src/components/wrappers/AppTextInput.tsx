import { useState, ReactNode } from 'react';
import {
    Image,
    ImageSourcePropType,
    ImageStyle,
    StyleProp,
    View,
    ViewStyle,
} from 'react-native';
import { TextInput, TextInputProps } from 'react-native-paper';
import { TEXT_INPUT_STYLE } from '../../styles/wrappers/appTextInputStyle';

interface AppTextInputProps extends Omit<TextInputProps, 'left' | 'right' | 'secureTextEntry'> {
    leftIcon?: ImageSourcePropType;
    rightIcon?: ReactNode; // any component/element — only used when isSensitive is false
    isSensitive?: boolean; // true for passwords or other fields that should be maskable

    leftIconWrapperStyle?: StyleProp<ViewStyle>;
    leftIconImageStyle?: StyleProp<ImageStyle>;
    rightIconWrapperStyle?: StyleProp<ViewStyle>;
}

export default function AppTextInput({
    leftIcon,
    rightIcon,
    isSensitive = false,
    style,
    leftIconWrapperStyle,
    leftIconImageStyle,
    rightIconWrapperStyle,
    contentStyle,
    ...textInputProps
}: AppTextInputProps) {
    const [isHidden, setIsHidden] = useState(isSensitive);

    function determineRightIcon() {
        if (isSensitive) {
            return (
                <TextInput.Icon
                    icon={isHidden ? 'eye-off' : 'eye'}
                    onPress={() => setIsHidden((prev) => !prev)}
                    forceTextInputFocus={false}
                    style={[TEXT_INPUT_STYLE.base.rightIconWrapper, rightIconWrapperStyle]}
                />
            );
        }

        if (rightIcon) {
            return (
                <TextInput.Icon
                    icon={() => (
                        <View style={[TEXT_INPUT_STYLE.base.rightIconWrapper, rightIconWrapperStyle]}>
                            {rightIcon}
                        </View>
                    )}
                />
            );
        }

        return undefined;
    }

    return (
        <TextInput
            {...textInputProps}
            style={[
                TEXT_INPUT_STYLE.base.input,
                textInputProps.multiline && TEXT_INPUT_STYLE.base.multilineInput,
                style,
            ]}
            contentStyle={[
                textInputProps.multiline && TEXT_INPUT_STYLE.base.multilineContent,
                contentStyle,
            ]}
            secureTextEntry={isSensitive && isHidden}
            cursorColor="black"
            underlineColor="transparent"
            activeUnderlineColor="transparent"
            left={
                leftIcon ? (
                    <TextInput.Icon
                        icon={() => (
                            <View style={[TEXT_INPUT_STYLE.base.leftIconWrapper, leftIconWrapperStyle]}>
                                <Image
                                    source={leftIcon}
                                    style={[TEXT_INPUT_STYLE.base.leftIcon, leftIconImageStyle] as StyleProp<ImageStyle>}
                                    resizeMode="contain"
                                />
                            </View>
                        )}
                    />
                ) : undefined
            }
            right={determineRightIcon()}
        />
    );
}