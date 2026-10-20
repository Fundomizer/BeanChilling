import { FieldError, Text } from "react-aria-components";
import { InputBase } from "../untitled-ui/base/input/input";
import { TextField } from "../untitled-ui/base/input/input";
import { Label } from "../untitled-ui/base/input/label";
import { cx } from "@/utils/cx";
import type { ComponentProps } from "react";

type InputType = ComponentProps<typeof TextField>["type"];

interface AppTextFieldProps {
    name: string;
    label: string;
    placeholder?: string;
    type?: InputType;
    errorMsg?: string;
    description?: string;
    isRequired?: boolean;
    isDisabled?: boolean;
    value?: string;
    onChange?: (value: string) => void;
    className?: string;
}

export default function AppTextInputField({
    name,
    label,
    placeholder,
    type = "text",
    errorMsg,
    description,
    isRequired,
    isDisabled,
    value,
    onChange,
    className,
}: AppTextFieldProps) {
    return (
        <TextField
            name={name}
            type={type}
            isRequired={isRequired}
            isDisabled={isDisabled}
            value={value}
            onChange={onChange}
            className={cx("flex flex-col gap-1.5", className)}
        >
            <Label>{label}</Label>
            <InputBase placeholder={placeholder} type={type} />
            {description && <Text slot="description">{description}</Text>}
            <FieldError>
                {({ validationDetails, defaultChildren }) =>
                    errorMsg && validationDetails.valueMissing ? errorMsg : defaultChildren
                }
            </FieldError>
        </TextField>
    );
}