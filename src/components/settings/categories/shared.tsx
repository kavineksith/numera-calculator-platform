// src/components/settings/categories/shared.tsx
// Layout primitives for the settings pages (v1.1.0 spacing overhaul).
//
// UI-SPACING fix: previously every switch row was
//   <div class="flex items-center justify-between"><Field ...><Switch/></Field></div>
// which stacked the capsule UNDER the label/hint, left-aligned — no same-line
// layout, no gap, no vertical rhythm. The primitives below give every row the
// same anatomy:
//
//   SettingRow   label+hint ......... [ capsule / control ]   (one line)
//   Field         label
//                 control (full width — selects, sliders, inputs)
//                 hint
//   SectionTitle  heading + description with consistent margins
//   InfoList      key: value fact boxes with row gaps
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * One-line row: text block on the left, a compact control (capsule switch,
 * small button) on the right. Vertically centred, fixed 16px gutter, so
 * labels and capsules line up across every category.
 */
export function SettingRow({
  label,
  hint,
  children,
  className,
}: {
  label: ReactNode;
  hint?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center gap-4 py-2", className)}>
      <div className="min-w-0 flex-1 space-y-0.5">
        <div className="text-sm font-medium leading-6">{label}</div>
        {hint && <div className="text-xs leading-5 opacity-70">{hint}</div>}
      </div>
      {children && (
        <div className="shrink-0 self-center">{children}</div>
      )}
    </div>
  );
}

/**
 * Stacked control: label above, full-width control (Select/Slider/Input),
 * hint below. Used where the control needs the whole row.
 */
export function Field({
  label,
  hint,
  children,
  className,
}: {
  label: ReactNode;
  hint?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("space-y-2 py-1", className)}>
      <label className="block text-sm font-medium leading-6">{label}</label>
      {children}
      {hint && <p className="text-xs leading-5 opacity-70">{hint}</p>}
    </div>
  );
}

/** Section heading with description; consistent top/bottom margins. */
export function SectionTitle({
  title,
  description,
}: {
  title: string;
  description?: string;
}) {
  return (
    <div className="pt-1 pb-2 space-y-1">
      <h3 className="text-base font-semibold leading-6">{title}</h3>
      {description && (
        <p className="text-xs leading-5 opacity-70">{description}</p>
      )}
    </div>
  );
}

/** Bordered fact box ("key: value" lines) used by privacy/about panels. */
export function InfoList({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-xl border p-4 text-xs leading-6 space-y-2",
        className,
      )}
    >
      {children}
    </div>
  );
}

/** Hairline separator between setting groups inside one category. */
export function Separator({ className }: { className?: string }) {
  return <div className={cn("border-t", className)} aria-hidden="true" />;
}
