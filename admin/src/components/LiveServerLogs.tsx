import type { LogLine } from "@/types/system";
import { cx } from "@/utils/cx";

const levelColor: Record<LogLine["level"], string> = {
    INFO: "text-emerald-400",
    WARN: "text-amber-400",
    ERROR: "text-red-400",
};

export function LiveServerLogs({ lines }: { lines: LogLine[] }) {
    return (
        <pre className="overflow-x-auto rounded-lg bg-[#0d1410] p-4 font-mono text-[13px] leading-6">
            {lines.map((line) => (
                <div key={line.id} className="flex gap-3 whitespace-pre">
                    <span className="text-gray-500">{line.time}</span>
                    <span className={cx("w-10 shrink-0", levelColor[line.level])}>{line.level}</span>
                    <span className="text-gray-200">{line.message}</span>
                    {line.detail && <span className="text-sky-400">{line.detail}</span>}
                </div>
            ))}
        </pre>
    );
}