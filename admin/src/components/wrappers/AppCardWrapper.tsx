import { cx } from "@/utils/cx";
import type { ComponentProps } from "react";

/**
 * Overall wrapper for components or UI elements that havea card design. Use this to keep the design consistent.
 * 
 * @param className pass in any Tailwind css to override or add further design on top of the current one
 */
export default function AppCardWrapper({ className, ...props }: ComponentProps<"section">) {
    return (
        <section
            className={cx("overflow-hidden rounded-xl border border-secondary bg-primary shadow-xs", className)}
            {...props}
        />
    )
}