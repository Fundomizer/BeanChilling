import { useState } from 'react';
import { Image, ImageSourcePropType, ImageStyle, StyleProp, View, ViewStyle } from 'react-native';
import { TextInput, TextInputProps } from 'react-native-paper';
import { TEXT_INPUT_STYLE } from '../../styles/wrappers/appTextInputStyle';

interface AppTextInputProps extends Omit<TextInputProps, 'left' | 'right' | 'secureTextEntry'> {
    leftIcon?: ImageSourcePropType;
    isSensitive?: boolean; // true for passwords or other fields that should be maskable
}

interface AppTextInputProps extends Omit<TextInputProps, 'left' | 'right' | 'secureTextEntry'> {
    leftIcon?: ImageSourcePropType;
    isSensitive?: boolean;
    leftIconWrapperStyle?: StyleProp<ViewStyle>;
    leftIconImageStyle?: StyleProp<ImageStyle>;
    rightIconWrapperStyle?: StyleProp<ViewStyle>;
}

export default function AppTextInput({
    leftIcon,
    isSensitive = false,
    style,
    leftIconWrapperStyle,
    leftIconImageStyle,
    rightIconWrapperStyle,
    ...textInputProps
}: AppTextInputProps) {
    const [isHidden, setIsHidden] = useState(isSensitive);

    return (
        <TextInput
        {...textInputProps}
        style={[TEXT_INPUT_STYLE.base.input, style]}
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
            right={
                isSensitive ? (
                    <TextInput.Icon
                        icon={isHidden ? 'eye-off' : 'eye'}
                        onPress={() => setIsHidden((prev) => !prev)}
                        forceTextInputFocus={false}
                        style={[TEXT_INPUT_STYLE.base.rightIconWrapper, rightIconWrapperStyle]}
                    />
                ) : undefined
            }
        />
    );
}