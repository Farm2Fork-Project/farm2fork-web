"use client";

import { useState } from "react";
import { useLanguage } from "./LanguageContext";
import type { GradableCrop } from "@/lib/api/contracts.ts";

type Grade = "A" | "B" | "C";

type Props = {
  crop: GradableCrop | "other";
  /** Current listing grade, so a later change in the form clears the mark here. */
  grade: Grade;
  onChoose: (grade: Grade) => void;
};

/** Helps the farmer grade by eye when there is no AI grade. The choice is theirs, not the AI's. */
export default function GradeGuide({ crop, grade, onChoose }: Props) {
  const { t } = useLanguage();
  const [chosen, setChosen] = useState<Grade | null>(null);
  const kind = crop === "mango" || crop === "other" ? crop : "grain";
  const active = chosen === grade ? chosen : null;

  return (
    <div className="grade-guide" role="group" aria-labelledby="grade-guide-title">
      <div id="grade-guide-title" className="ai-label">{t("farmer.ai.guide.title")}</div>
      <p className="ai-note">{t(`farmer.ai.guide.${kind}.how`)}</p>
      <div className="grade-guide-options">
        {(["A", "B", "C"] as const).map((option) => (
          <button
            key={option}
            type="button"
            className="grade-guide-option"
            aria-pressed={active === option}
            onClick={() => {
              setChosen(option);
              onChoose(option);
            }}
          >
            <strong>{t("farmer.ai.guide.grade").replace("{grade}", option)}</strong>
            <span>{t(`farmer.ai.guide.${kind}.${option}`)}</span>
          </button>
        ))}
      </div>
      <p className="ai-note">{t(`farmer.ai.guide.${kind}.note`)} {t("farmer.ai.guide.source")}</p>
      <p className="grade-guide-chosen" role="status">
        {active ? t("farmer.ai.guide.chosen").replace("{grade}", active) : ""}
      </p>
    </div>
  );
}
