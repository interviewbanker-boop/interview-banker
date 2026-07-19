import React from "react";
import Link from "next/link";
import { MapPinIcon, CalendarIcon, ArrowRightIcon } from "@/components/icons";
import { cn } from "@/lib/utils";
import type { CampusJob } from "@/types";

interface CampusRecruitmentProps {
  jobs: CampusJob[];
}

export default function CampusRecruitment({ jobs }: CampusRecruitmentProps) {
  return (
    <section className="py-20 bg-white">
      <div className="container-page">
        <div className="flex items-end justify-between mb-10">
          <div>
            <h2 className="text-3xl sm:text-4xl font-bold text-foreground">
              Job Board
            </h2>
            <p className="mt-2 text-muted-foreground">
              Updated Daily · Filter & Apply Directly
            </p>
          </div>
          <Link
            href="/campus"
            className="hidden sm:inline-flex items-center gap-1.5 text-sm text-primary font-medium hover:underline"
          >
            View All Campus Jobs
            <ArrowRightIcon size={14} />
          </Link>
        </div>

        {/* Job list */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {jobs.map((job) => (
            <Link
              key={job.id}
              href={job.link || "/campus"}
              className="block bg-muted/30 rounded-xl p-4 border border-border hover:border-primary/30 hover:shadow-md transition-[box-shadow,border-color] duration-200 group"
            >
              <div className="flex items-start justify-between mb-3">
                <span
                  className={cn(
                    "text-[10px] font-semibold px-2 py-0.5 rounded-full",
                    job.type === "Fall"
                      ? "bg-orange-50 text-orange-600"
                      : "bg-green-50 text-green-600"
                  )}
                >
                  {job.type}
                </span>
                <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                  <CalendarIcon size={10} />
                  {job.updatedAt}
                </span>
              </div>
              <h3 className="font-semibold text-sm text-foreground mb-2 group-hover:text-primary transition-colors">
                {job.company}
              </h3>
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <MapPinIcon size={10} />
                {job.locations.join("、")}
              </div>
            </Link>
          ))}
        </div>

        <div className="mt-6 text-center sm:hidden">
          <Link
            href="/campus"
            className="inline-flex items-center gap-1.5 text-sm text-primary font-medium"
          >
            View All Campus Jobs
            <ArrowRightIcon size={14} />
          </Link>
        </div>
      </div>
    </section>
  );
}
