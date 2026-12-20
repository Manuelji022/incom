import { ResultFigure } from "@/components/primitives/result-figure";
import type { PortfolioFormat, PortfolioCopy } from "./portfolio-format";

type WealthHeaderProps = {
  copy: PortfolioCopy;
  fmt: PortfolioFormat;
  currentCents: number;
  investedCents: number;
  growthCents: number;
  fundCount: number;
};

/** "Tienes" with the total as the hero figure, and one sentence on what was put in and how it grew. */
export function WealthHeader({ copy, fmt, currentCents, investedCents, growthCents, fundCount }: WealthHeaderProps) {
  const summary = fmt.fill(copy.walletSummary, {
    count: fundCount,
    fundWord: fmt.fundWord(fundCount),
    invested: fmt.money(investedCents),
    growth: "\u0000",
  });
  const [before = "", after = ""] = summary.split("\u0000");
  const gainTone = growthCents > 0 ? "text-positive-foreground" : growthCents < 0 ? "text-danger-foreground" : "";

  return (
    <section aria-labelledby="portfolio-wealth-title" className="flex flex-col gap-2">
      <p id="portfolio-wealth-title" className="font-sans text-[28px]/8 font-semibold tracking-[-0.02em] text-primary-foreground md:text-sentence md:leading-14 md:tracking-[-0.03em]">
        {copy.tienes}
      </p>
      <ResultFigure
        value={fmt.money(currentCents)}
        className="text-[88px]/[81px] font-semibold tracking-[-0.055em] text-primary-foreground md:text-[160px]/[147px]"
      />
      <p className="max-w-[24ch] font-sans text-[28px]/8 font-semibold tracking-[-0.02em] text-balance text-primary-foreground md:max-w-none md:text-sentence md:leading-15 md:tracking-[-0.03em]">
        {before}
        <span className={gainTone}>{fmt.money(growthCents)}</span>
        {after}
      </p>
    </section>
  );
}
