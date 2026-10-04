import type { ReactNode } from "react";
import AppCardWrapper from "@/components/wrappers/AppCardWrapper";

interface AppMetricsCardProps {
    label: string;
    data: string | number;
    icon?: ReactNode;
    /**
     * You can have custom react components rendered in the subtitle. 
     * If you just want a simple string then just pass one and it will return a <p> tag 
     * with the `subtitle` as the content and the class being "metric-card-subtitle"
     */
    subtitle?: string | ReactNode;
    color?: ColorVariant;
}

type ColorVariant = "amber" | "green" | "blue" | "red";

export default function AppMetricsCard({ label, data, icon, subtitle, color = "blue" }: AppMetricsCardProps) {
    return (
        <AppCardWrapper className="metric-card-container">
            {icon && color && (
                <div className={`metric-card-icon metric-card-icon--${color}`}>
                    {icon}
                </div>
            )}
            <div className="metric-card-text">
                <p className="metric-card-label">{label}</p>
                <p className="metric-card-data">{data}</p>
                {
                    typeof subtitle === "string"
                        ? <p className="metric-card-subtitle">{subtitle}</p>
                        : subtitle
                }
            </div>
        </AppCardWrapper>
    );
}