import { renderTemplate } from "@/lib/template";
import type { PortfolioRow, PortfolioTransfer } from "../lib/portfolio";
import type { PortfolioFormat, PortfolioCopy } from "./portfolio-format";

type RebalancePlanProps = {
  rows: PortfolioRow[];
  transfers: PortfolioTransfer[];
  copy: PortfolioCopy;
  fmt: PortfolioFormat;
};

/** "Qué hacer": one sentence per transfer, with the amount underlined. */
export function RebalancePlan({ rows, transfers, copy, fmt }: RebalancePlanProps) {
  const onTarget = rows.length > 0 && rows.every((row) => row.status === "balanced") && rows.reduce((sum, row) => sum + row.targetBps, 0) === 10_000;
  const nameOf = (id: string) => rows.find((row) => row.id === id)?.name ?? "";

  return (
    <section aria-labelledby="portfolio-plan-title" className="flex flex-col gap-4">
      <h2 id="portfolio-plan-title" className="text-sm/5 font-medium text-secondary-foreground">{copy.whatToDo}</h2>
      {transfers.length === 0 ? (
        <p className="text-[26px]/[31px] font-semibold tracking-[-0.02em] text-primary-foreground md:text-heading md:leading-12 md:tracking-[-0.025em]">{onTarget ? copy.noTransfers : "—"}</p>
      ) : (
        <ol className="flex flex-col gap-5">
          {transfers.map((transfer) => {
            const sentence = renderTemplate(copy.transferSentence, {
              amount: <span className="font-semibold tabular-nums underline decoration-2 underline-offset-[6px]">{fmt.money(transfer.cents)}</span>,
              from: nameOf(transfer.fromId),
              to: nameOf(transfer.toId),
            });
            return (
              <li
                key={`${transfer.fromId}-${transfer.toId}`}
                className="text-[26px]/[31px] font-semibold tracking-[-0.02em] text-balance text-primary-foreground md:text-heading md:leading-12 md:tracking-[-0.025em]"
              >
                {sentence}
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
