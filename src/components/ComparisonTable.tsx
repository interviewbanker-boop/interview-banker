import React from "react";
import { CheckIcon, MinusIcon, XIcon } from "@/components/icons";
import { cn } from "@/lib/utils";
import type { ComparisonProduct, ComparisonRow } from "@/types";

interface ComparisonTableProps {
  products: ComparisonProduct[];
  rows: ComparisonRow[];
}

function renderCell(value: string | boolean) {
  if (value === true) {
    return <CheckIcon size={18} className="text-green-500 mx-auto" />;
  }
  if (value === false) {
    return <XIcon size={18} className="text-red-400 mx-auto" />;
  }
  if (value === "—") {
    return <MinusIcon size={18} className="text-gray-300 mx-auto" />;
  }
  if (typeof value === "string") {
    // Color-code risk levels and ratings
    const isPositive =
      value.includes("Very Low") ||
      value.includes("Industry Leading") ||
      value.includes("$29.99");
    const isNegative = value.includes("High") || value.includes("Medium");
    return (
      <span
        className={cn(
          "text-xs font-medium",
          isPositive && "text-green-600",
          isNegative && "text-red-500",
          !isPositive && !isNegative && "text-muted-foreground"
        )}
      >
        {value}
      </span>
    );
  }
  return null;
}

export default function ComparisonTable({
  products,
  rows,
}: ComparisonTableProps) {
  return (
    <section className="py-20 bg-white">
      <div className="container-page">
        <div className="text-center mb-12">
          <h2 className="text-3xl sm:text-4xl font-bold text-foreground">
            Comprehensive Product Comparison
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">
            InterviewBanker leads across every dimension
          </p>
        </div>

        {/* Table */}
        <div className="overflow-x-auto -mx-4 px-4">
          <table className="w-full min-w-[700px] border-collapse">
            <thead>
              <tr className="border-b-2 border-border">
                <th className="text-left py-4 px-4 text-sm font-semibold text-muted-foreground w-40">
                  Feature Comparison
                </th>
                {products.map((p) => (
                  <th key={p.key} className="py-4 px-3 text-center">
                    <div
                      className={cn(
                        "flex flex-col items-center gap-1",
                        p.recommended &&
                          "text-primary"
                      )}
                    >
                      <span className="text-sm font-bold">{p.name}</span>
                      {p.recommended && (
                        <span className="text-[10px] bg-primary/10 text-primary px-2 py-0.5 rounded-full font-medium">
                          Recommended
                        </span>
                      )}
                      {p.discount && (
                        <span className="text-[10px] bg-red-50 text-red-500 px-2 py-0.5 rounded-full font-medium">
                          {p.discount}
                        </span>
                      )}
                      <span className="text-xs text-muted-foreground">
                        {p.price}
                      </span>
                      {p.originalPrice && (
                        <span className="text-[10px] text-muted-foreground line-through">
                          {p.originalPrice}
                        </span>
                      )}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => (
                <tr
                  key={row.feature}
                  className={cn(
                    "border-b border-border hover:bg-muted/30 transition-colors",
                    i % 2 === 0 && "bg-muted/10"
                  )}
                >
                  <td className="py-3.5 px-4 text-sm font-medium text-foreground">
                    {row.feature}
                  </td>
                  <td
                    className={cn(
                      "py-3.5 px-3 text-center",
                      "bg-primary/[0.03]"
                    )}
                  >
                    {renderCell(row.gank)}
                  </td>
                  <td className="py-3.5 px-3 text-center">
                    {renderCell(row.cluely)}
                  </td>
                  <td className="py-3.5 px-3 text-center">
                    {renderCell(row.interviewCoder)}
                  </td>
                  <td className="py-3.5 px-3 text-center">
                    {renderCell(row.competitorIn)}
                  </td>
                  <td className="py-3.5 px-3 text-center">
                    {renderCell(row.competitorWa)}
                  </td>
                  <td className="py-3.5 px-3 text-center">
                    {renderCell(row.competitorGou)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
