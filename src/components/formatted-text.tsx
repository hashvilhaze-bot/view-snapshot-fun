import { Fragment, type ReactNode } from "react";
import { spanColor, textSizes, storedRuns, type RichSpan } from "@/lib/inline-text";
import { safeAddress } from "@/lib/safe-address";

export function FormattedText({
  text,
  runs,
}: {
  text: string;
  runs?: RichSpan[] | null | undefined;
}) {
  const matched = storedRuns(text, runs);
  if (!matched) return <>{text}</>;
  return (
    <>
      {matched.map((s, i) => {
        let child: ReactNode = s.text.split("\n").map((line, j) => (
          <Fragment key={j}>
            {j > 0 && <br />}
            {line}
          </Fragment>
        ));
        if (s.bold) child = <strong>{child}</strong>;
        if (s.italic) child = <em>{child}</em>;
        if (s.underline) child = <u>{child}</u>;
        if (s.href && safeAddress(s.href))
          child = (
            <a href={s.href} className="p-link">
              {child}
            </a>
          );
        if (s.color || s.size)
          child = (
            <span
              style={{
                color: s.color && spanColor(s.color),
                fontSize: s.size && textSizes[s.size],
              }}
            >
              {child}
            </span>
          );
        return <Fragment key={i}>{child}</Fragment>;
      })}
    </>
  );
}
