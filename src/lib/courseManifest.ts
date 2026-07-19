// ============================================================
// InterviewBanker — Course Manifest
// Generated from out/ directory. Edge cases documented inline.
// ============================================================

export interface LessonMeta {
  lessonId: string;
  title: string;
  /** File name or directory name containing the viewer HTML */
  viewerSource: string;
  /** Directory name containing slide PNGs */
  slidesDir: string;
  /** Relative path prefix from out/ for all assets */
  basePath: string;
  totalSlides: number;
  hasPdf: boolean;
}

export interface ModuleMeta {
  moduleId: string;
  title: string;
  /** Short description derived from module title */
  description: string;
  lessons: LessonMeta[];
}

/**
 * Course manifest — all modules and lessons discoverable in out/.
 *
 * Edge cases handled:
 * - IBIG-04-02: viewer is inside a directory (not a flat .html file)
 * - IBIG-04-10, IBIG-06-07, IBIG-06-11: slides use "-viewer-slides" suffix
 * - Module 5: uses "--06-01-" naming (no "IBIG-" prefix)
 * - IBIG-06-07/08/09: all titled "MA Qualitative 30 Minutes" — differentiated by lessonId
 */
export const COURSE_MODULES: ModuleMeta[] = [
  {
    moduleId: "module-1",
    title: "Action Plan & Quick Start Guide",
    description: "Get started with your investment banking interview preparation — action plans, checklists, and process overviews.",
    lessons: [
      {
        lessonId: "IBIG-01-01",
        title: "Quick Start Guide",
        viewerSource: "Module-1-Action-Plan-and-Quick-Start-Guide--IBIG-01-01-Quick-Start-Guide-viewer.html",
        slidesDir: "Module-1-Action-Plan-and-Quick-Start-Guide--IBIG-01-01-Quick-Start-Guide-slides",
        basePath: "",
        totalSlides: 17,
        hasPdf: true,
      },
      {
        lessonId: "IBIG-01-03",
        title: "Interview Process Differences",
        viewerSource: "Module-1-Action-Plan-and-Quick-Start-Guide--IBIG-01-03-Interview-Process-Differences-viewer.html",
        slidesDir: "Module-1-Action-Plan-and-Quick-Start-Guide--IBIG-01-03-Interview-Process-Differences-slides",
        basePath: "",
        totalSlides: 16,
        hasPdf: true,
      },
    ],
  },
  {
    moduleId: "module-2",
    title: "Resume Walkthrough Tutorials",
    description: "Step-by-step resume guides for every career stage — undergrad, MBA, career changer, and IB exit opportunities.",
    lessons: [
      {
        lessonId: "IBIG-02-01",
        title: "Walk Through Your Resume",
        viewerSource: "Module-2-Resume-Walkthrough-Tutorials--IBIG-02-01-Walk-Through-Resume-viewer.html",
        slidesDir: "Module-2-Resume-Walkthrough-Tutorials--IBIG-02-01-Walk-Through-Resume-slides",
        basePath: "",
        totalSlides: 14,
        hasPdf: true,
      },
      {
        lessonId: "IBIG-02-02",
        title: "Undergrad & Recent Grad Templates",
        viewerSource: "Module-2-Resume-Walkthrough-Tutorials--IBIG-02-02-Undergrad-Recent-Grad-Templates-viewer.html",
        slidesDir: "Module-2-Resume-Walkthrough-Tutorials--IBIG-02-02-Undergrad-Recent-Grad-Templates-slides",
        basePath: "",
        totalSlides: 11,
        hasPdf: true,
      },
      {
        lessonId: "IBIG-02-03",
        title: "MBA-Level & Career Changer Templates",
        viewerSource: "Module-2-Resume-Walkthrough-Tutorials--IBIG-02-03-MBA-Level-Career-Changer-Templates-viewer.html",
        slidesDir: "Module-2-Resume-Walkthrough-Tutorials--IBIG-02-03-MBA-Level-Career-Changer-Templates-slides",
        basePath: "",
        totalSlides: 13,
        hasPdf: true,
      },
      {
        lessonId: "IBIG-02-04",
        title: "IB Exit Opportunity Templates",
        viewerSource: "Module-2-Resume-Walkthrough-Tutorials--IBIG-02-04-IB-Exit-Opportunity-Templates-viewer.html",
        slidesDir: "Module-2-Resume-Walkthrough-Tutorials--IBIG-02-04-IB-Exit-Opportunity-Templates-slides",
        basePath: "",
        totalSlides: 20,
        hasPdf: true,
      },
    ],
  },
  {
    moduleId: "module-3",
    title: "Fit Questions & Discussing Markets & Deals",
    description: "Master behavioral and fit questions, learn to discuss markets, companies, and your own deal experience with confidence.",
    lessons: [
      {
        lessonId: "IBIG-03-01",
        title: "Fit Questions",
        viewerSource: "Module-3-Fit-Questions-and-Discussing-Markets-and-Deals--IBIG-03-01-Fit-Questions-viewer.html",
        slidesDir: "Module-3-Fit-Questions-and-Discussing-Markets-and-Deals--IBIG-03-01-Fit-Questions-slides",
        basePath: "",
        totalSlides: 17,
        hasPdf: true,
      },
      {
        lessonId: "IBIG-03-02",
        title: "Deals, Companies & Markets",
        viewerSource: "Module-3-Fit-Questions-and-Discussing-Markets-and-Deals--IBIG-03-02-Deals-Companies-Markets-viewer.html",
        slidesDir: "Module-3-Fit-Questions-and-Discussing-Markets-and-Deals--IBIG-03-02-Deals-Companies-Markets-slides",
        basePath: "",
        totalSlides: 16,
        hasPdf: true,
      },
      {
        lessonId: "IBIG-03-03",
        title: "Your Own Deals",
        viewerSource: "Module-3-Fit-Questions-and-Discussing-Markets-and-Deals--IBIG-03-03-Your-Own-Deals-viewer.html",
        slidesDir: "Module-3-Fit-Questions-and-Discussing-Markets-and-Deals--IBIG-03-03-Your-Own-Deals-slides",
        basePath: "",
        totalSlides: 20,
        hasPdf: true,
      },
    ],
  },
  {
    moduleId: "module-4",
    title: "Technical Questions & Answers",
    description: "Comprehensive technical interview prep — accounting, valuation, DCF, M&A, LBO, and industry-specific questions.",
    lessons: [
      {
        lessonId: "IBIG-04-01",
        title: "Core Concepts",
        viewerSource: "Module-4-Technical-Questions-and-Answers--IBIG-04-01-Core-Concepts-viewer.html",
        slidesDir: "Module-4-Technical-Questions-and-Answers--IBIG-04-01-Core-Concepts-slides",
        basePath: "",
        totalSlides: 10,
        hasPdf: true,
      },
      {
        lessonId: "IBIG-04-02",
        title: "Accounting & 3 Statements",
        viewerSource: "Module-4-Technical-Questions-and-Answers--IBIG-04-02-Accounting-3-Statements-viewer.html",
        slidesDir: "slides",
        basePath: "Module-4-Technical-Questions-and-Answers--IBIG-04-02-Accounting-3-Statements-viewer",
        totalSlides: 11,
        hasPdf: true,
      },
      {
        lessonId: "IBIG-04-03",
        title: "More Advanced Accounting",
        viewerSource: "Module-4-Technical-Questions-and-Answers--IBIG-04-03-More-Adv-Accounting-viewer.html",
        slidesDir: "Module-4-Technical-Questions-and-Answers--IBIG-04-03-More-Adv-Accounting-slides",
        basePath: "",
        totalSlides: 10,
        hasPdf: true,
      },
      {
        lessonId: "IBIG-04-04",
        title: "Equity Value, Enterprise Value, Metrics & Multiples",
        viewerSource: "Module-4-Technical-Questions-and-Answers--IBIG-04-04-Equity-Value-Enterprise-Value-Metrics-Multiples-viewer.html",
        slidesDir: "Module-4-Technical-Questions-and-Answers--IBIG-04-04-Equity-Value-Enterprise-Value-Metrics-Multiples-slides",
        basePath: "",
        totalSlides: 11,
        hasPdf: true,
      },
      {
        lessonId: "IBIG-04-05",
        title: "Valuation & DCF Analysis",
        viewerSource: "Module-4-Technical-Questions-and-Answers--IBIG-04-05-Valuation-DCF-Analysis-viewer.html",
        slidesDir: "Module-4-Technical-Questions-and-Answers--IBIG-04-05-Valuation-DCF-Analysis-slides",
        basePath: "",
        totalSlides: 11,
        hasPdf: true,
      },
      {
        lessonId: "IBIG-04-06",
        title: "M&A Deals & Merger Models",
        viewerSource: "Module-4-Technical-Questions-and-Answers--IBIG-04-06-MA-Deals-Merger-Models-viewer.html",
        slidesDir: "Module-4-Technical-Questions-and-Answers--IBIG-04-06-MA-Deals-Merger-Models-slides",
        basePath: "",
        totalSlides: 11,
        hasPdf: true,
      },
      {
        lessonId: "IBIG-04-07",
        title: "Leveraged Buyouts & LBO Models",
        viewerSource: "Module-4-Technical-Questions-and-Answers--IBIG-04-07-Leveraged-Buyouts-LBO-Models-viewer.html",
        slidesDir: "Module-4-Technical-Questions-and-Answers--IBIG-04-07-Leveraged-Buyouts-LBO-Models-slides",
        basePath: "",
        totalSlides: 11,
        hasPdf: true,
      },
      {
        lessonId: "IBIG-04-08",
        title: "Industry-Specific & Restructuring Overview",
        viewerSource: "Module-4-Technical-Questions-and-Answers--IBIG-04-08-Industry-Specific-Restructuring-Overview-viewer.html",
        slidesDir: "Module-4-Technical-Questions-and-Answers--IBIG-04-08-Industry-Specific-Restructuring-Overview-slides",
        basePath: "",
        totalSlides: 10,
        hasPdf: true,
      },
      {
        lessonId: "IBIG-04-09",
        title: "DCM, ECM & LevFin",
        viewerSource: "Module-4-Technical-Questions-and-Answers--IBIG-04-09-DCM-ECM-LevFin-viewer.html",
        slidesDir: "Module-4-Technical-Questions-and-Answers--IBIG-04-09-DCM-ECM-LevFin-slides",
        basePath: "",
        totalSlides: 12,
        hasPdf: true,
      },
      {
        lessonId: "IBIG-04-10",
        title: "Private Companies",
        viewerSource: "Module-4-Technical-Questions-and-Answers--IBIG-04-10-Private-Companies-viewer.html",
        slidesDir: "Module-4-Technical-Questions-and-Answers--IBIG-04-10-Private-Companies-viewer-slides",
        basePath: "",
        totalSlides: 9,
        hasPdf: true,
      },
    ],
  },
  {
    moduleId: "module-5",
    title: "Interactive Quizzes",
    description: "Test your knowledge with interactive quiz decks covering key investment banking interview topics.",
    lessons: [
      {
        lessonId: "06-01",
        title: "Quiz Overview",
        viewerSource: "Module-5-Interactive-Quizzes--06-01-Quiz-Overview-viewer.html",
        slidesDir: "Module-5-Interactive-Quizzes--06-01-Quiz-Overview-slides",
        basePath: "",
        totalSlides: 10,
        hasPdf: true,
      },
    ],
  },
  {
    moduleId: "module-6",
    title: "Case Study Exercises",
    description: "Practice with timed case studies — 3-statement models, DCF, M&A, LBO, and debt/equity exercises from 30 min to 2 hours.",
    lessons: [
      {
        lessonId: "IBIG-06-01",
        title: "Three Statements — 30 Minutes",
        viewerSource: "Module-6-Case-Study-Exercises--IBIG-06-01-Three-Statements-30-Minutes-viewer.html",
        slidesDir: "Module-6-Case-Study-Exercises--IBIG-06-01-Three-Statements-30-Minutes-slides",
        basePath: "",
        totalSlides: 19,
        hasPdf: true,
      },
      {
        lessonId: "IBIG-06-02",
        title: "Three Statements — 60 Minutes",
        viewerSource: "Module-6-Case-Study-Exercises--IBIG-06-02-Three-Statements-60-Minutes-viewer.html",
        slidesDir: "Module-6-Case-Study-Exercises--IBIG-06-02-Three-Statements-60-Minutes-slides",
        basePath: "",
        totalSlides: 24,
        hasPdf: true,
      },
      {
        lessonId: "IBIG-06-04",
        title: "Equity Value & Enterprise Value — 30 Minutes",
        viewerSource: "Module-6-Case-Study-Exercises--IBIG-06-04-Equity-Value-Enterprise-Value-30-Minutes-viewer.html",
        slidesDir: "Module-6-Case-Study-Exercises--IBIG-06-04-Equity-Value-Enterprise-Value-30-Minutes-slides",
        basePath: "",
        totalSlides: 15,
        hasPdf: true,
      },
      {
        lessonId: "IBIG-06-05",
        title: "Valuation & DCF — 90 Minutes",
        viewerSource: "Module-6-Case-Study-Exercises--IBIG-06-05-Valuation-DCF-90-Minutes-viewer.html",
        slidesDir: "Module-6-Case-Study-Exercises--IBIG-06-05-Valuation-DCF-90-Minutes-slides",
        basePath: "",
        totalSlides: 16,
        hasPdf: true,
      },
      {
        lessonId: "IBIG-06-06",
        title: "Valuation & DCF — 30 Minutes",
        viewerSource: "Module-6-Case-Study-Exercises--IBIG-06-06-Valuation-DCF-30-Minutes-viewer.html",
        slidesDir: "Module-6-Case-Study-Exercises--IBIG-06-06-Valuation-DCF-30-Minutes-slides",
        basePath: "",
        totalSlides: 13,
        hasPdf: true,
      },
      {
        lessonId: "IBIG-06-07",
        title: "M&A Qualitative — 30 Minutes (Set 1)",
        viewerSource: "Module-6-Case-Study-Exercises--IBIG-06-07-MA-Qualitative-30-Minutes-viewer.html",
        slidesDir: "Module-6-Case-Study-Exercises--IBIG-06-07-MA-Qualitative-30-Minutes-viewer-slides",
        basePath: "",
        totalSlides: 12,
        hasPdf: true,
      },
      {
        lessonId: "IBIG-06-08",
        title: "M&A Qualitative — 30 Minutes (Set 2)",
        viewerSource: "Module-6-Case-Study-Exercises--IBIG-06-08-MA-Qualitative-30-Minutes-viewer.html",
        slidesDir: "Module-6-Case-Study-Exercises--IBIG-06-08-MA-Qualitative-30-Minutes-slides",
        basePath: "",
        totalSlides: 12,
        hasPdf: true,
      },
      {
        lessonId: "IBIG-06-09",
        title: "M&A Qualitative — 30 Minutes (Set 3)",
        viewerSource: "Module-6-Case-Study-Exercises--IBIG-06-09-MA-Qualitative-30-Minutes-viewer.html",
        slidesDir: "Module-6-Case-Study-Exercises--IBIG-06-09-MA-Qualitative-30-Minutes-slides",
        basePath: "",
        totalSlides: 9,
        hasPdf: true,
      },
      {
        lessonId: "IBIG-06-10",
        title: "M&A AC Case Study — 30 Minutes",
        viewerSource: "Module-6-Case-Study-Exercises--IBIG-06-10-MA-AC-Case-Study-30-Minutes-viewer.html",
        slidesDir: "Module-6-Case-Study-Exercises--IBIG-06-10-MA-AC-Case-Study-30-Minutes-slides",
        basePath: "",
        totalSlides: 11,
        hasPdf: true,
      },
      {
        lessonId: "IBIG-06-11",
        title: "M&A Calculations — 60 Minutes",
        viewerSource: "Module-6-Case-Study-Exercises--IBIG-06-11-MA-Calculations-60-Minutes-viewer.html",
        slidesDir: "Module-6-Case-Study-Exercises--IBIG-06-11-MA-Calculations-60-Minutes-viewer-slides",
        basePath: "",
        totalSlides: 12,
        hasPdf: true,
      },
      {
        lessonId: "IBIG-06-12",
        title: "M&A Full Model — 90 Minutes",
        viewerSource: "Module-6-Case-Study-Exercises--IBIG-06-12-MA-Full-Model-90-Minutes-viewer.html",
        slidesDir: "Module-6-Case-Study-Exercises--IBIG-06-12-MA-Full-Model-90-Minutes-slides",
        basePath: "",
        totalSlides: 14,
        hasPdf: true,
      },
      {
        lessonId: "IBIG-06-13",
        title: "Paper LBO Model — 30 Minutes",
        viewerSource: "Module-6-Case-Study-Exercises--IBIG-06-13-Paper-LBO-Model-30-Minutes-viewer.html",
        slidesDir: "Module-6-Case-Study-Exercises--IBIG-06-13-Paper-LBO-Model-30-Minutes-slides",
        basePath: "",
        totalSlides: 10,
        hasPdf: true,
      },
      {
        lessonId: "IBIG-06-14",
        title: "Simple LBO Model — 60 Minutes",
        viewerSource: "Module-6-Case-Study-Exercises--IBIG-06-14-Simple-LBO-Model-60-Minutes-viewer.html",
        slidesDir: "Module-6-Case-Study-Exercises--IBIG-06-14-Simple-LBO-Model-60-Minutes-slides",
        basePath: "",
        totalSlides: 19,
        hasPdf: true,
      },
      {
        lessonId: "IBIG-06-15",
        title: "Mid LBO Model — 90 Minutes",
        viewerSource: "Module-6-Case-Study-Exercises--IBIG-06-15-Mid-LBO-Model-90-Minutes-viewer.html",
        slidesDir: "Module-6-Case-Study-Exercises--IBIG-06-15-Mid-LBO-Model-90-Minutes-slides",
        basePath: "",
        totalSlides: 22,
        hasPdf: true,
      },
      {
        lessonId: "IBIG-06-16",
        title: "Mid LBO — 2 Hours",
        viewerSource: "Module-6-Case-Study-Exercises--IBIG-06-16-Mid-LBO-2-Hours-viewer.html",
        slidesDir: "Module-6-Case-Study-Exercises--IBIG-06-16-Mid-LBO-2-Hours-slides",
        basePath: "",
        totalSlides: 16,
        hasPdf: true,
      },
      {
        lessonId: "IBIG-06-17",
        title: "Debt & Equity — 60 Minutes",
        viewerSource: "Module-6-Case-Study-Exercises--IBIG-06-17-Debt-Equity-60-Minutes-viewer.html",
        slidesDir: "Module-6-Case-Study-Exercises--IBIG-06-17-Debt-Equity-60-Minutes-slides",
        basePath: "",
        totalSlides: 11,
        hasPdf: true,
      },
    ],
  },
  {
    moduleId: "supplemental",
    title: "Supplemental Materials",
    description: "Additional resources including networking strategies and other complementary content.",
    lessons: [
      {
        lessonId: "supplemental-01",
        title: "Networking Strategies",
        viewerSource: "viewer.html",
        slidesDir: "slides",
        basePath: "",
        totalSlides: 27,
        hasPdf: true,
      },
    ],
  },
];

/** Flattened lesson lookup by lessonId. */
export const LESSONS_BY_ID = new Map<string, LessonMeta>(
  COURSE_MODULES.flatMap((m) => m.lessons.map((l) => [l.lessonId, l]))
);

/** Module lookup by moduleId. */
export const MODULES_BY_ID = new Map<string, ModuleMeta>(
  COURSE_MODULES.map((m) => [m.moduleId, m])
);

/** Find which module a lesson belongs to. */
export function findModuleForLesson(lessonId: string): ModuleMeta | undefined {
  return COURSE_MODULES.find((m) => m.lessons.some((l) => l.lessonId === lessonId));
}

/** Get the total number of lessons in a module. */
export function getLessonCount(moduleId: string): number {
  return MODULES_BY_ID.get(moduleId)?.lessons.length ?? 0;
}
