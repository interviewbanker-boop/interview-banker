/**
 * Scan out/ directory and print course manifest as JSON.
 * Run: npx tsx scripts/scan-courses.ts
 */
import * as fs from "fs";
import * as path from "path";

const OUT_DIR = path.resolve(__dirname, "..", "out");

interface SlideInfo {
  file: string;
  num: number;
}

interface Lesson {
  lessonId: string;       // e.g. "IBIG-01-01-Quick-Start-Guide"
  title: string;          // e.g. "Quick Start Guide"
  viewerHtml: string;     // file name
  slidesDir: string;
  totalSlides: number;
  hasPdf: boolean;
}

interface Module {
  moduleId: string;       // e.g. "module-1"
  title: string;          // e.g. "Action Plan and Quick Start Guide"
  lessons: Lesson[];
}

function parseModuleFromDirName(dirName: string): { moduleId: string; title: string } | null {
  // Module-1-Action-Plan-and-Quick-Start-Guide--IBIG-01-01-Quick-Start-Guide-slides
  const match = dirName.match(/^Module-(\d+)-(.+?)--IBIG-/);
  if (!match) return null;
  const num = match[1];
  const title = match[2].replace(/-/g, " ");
  return { moduleId: `module-${num}`, title };
}

function parseModuleFromViewer(fileName: string): { moduleId: string; title: string } | null {
  // Module-1-Action-Plan-and-Quick-Start-Guide--IBIG-01-01-Quick-Start-Guide-viewer.html
  const match = fileName.match(/^Module-(\d+)-(.+?)--IBIG-/);
  if (!match) return null;
  const num = match[1];
  const title = match[2].replace(/-/g, " ");
  return { moduleId: `module-${num}`, title };
}

function parseLessonFromDirName(dirName: string): { lessonId: string; title: string } | null {
  // Module-1-Action-Plan-and-Quick-Start-Guide--IBIG-01-01-Quick-Start-Guide-slides
  const match = dirName.match(/--(IBIG-\d+-\d+)-(.+?)-slides$/);
  if (!match) return null;
  return { lessonId: match[1], title: match[2].replace(/-/g, " ") };
}

function parseLessonFromViewer(fileName: string): { lessonId: string; title: string } | null {
  // Module-1-Action-Plan-and-Quick-Start-Guide--IBIG-01-01-Quick-Start-Guide-viewer.html
  const match = fileName.match(/--(IBIG-\d+-\d+)-(.+?)-viewer\.html$/);
  if (!match) return null;
  return { lessonId: match[1], title: match[2].replace(/-/g, " ") };
}

function countSlides(slidesDir: string): number {
  try {
    const files = fs.readdirSync(slidesDir);
    const pngFiles = files.filter(f => f.match(/^slide[_-]\d+\.png$/));
    return pngFiles.length;
  } catch {
    return 0;
  }
}

function main() {
  const entries = fs.readdirSync(OUT_DIR);

  // Map: moduleId -> Module
  const moduleMap = new Map<string, Module>();

  // Find all viewer.html files
  const viewerFiles = entries.filter(f => f.endsWith("-viewer.html"));

  for (const viewerFile of viewerFiles) {
    const modInfo = parseModuleFromViewer(viewerFile);
    const lesInfo = parseLessonFromViewer(viewerFile);
    if (!modInfo || !lesInfo) {
      console.error(`Could not parse: ${viewerFile}`);
      continue;
    }

    if (!moduleMap.has(modInfo.moduleId)) {
      moduleMap.set(modInfo.moduleId, {
        moduleId: modInfo.moduleId,
        title: modInfo.title,
        lessons: [],
      });
    }

    const mod = moduleMap.get(modInfo.moduleId)!;

    // Find matching slides dir
    const slidesDirName = viewerFile.replace("-viewer.html", "-slides");
    const slidesDirPath = path.join(OUT_DIR, slidesDirName);
    const totalSlides = countSlides(slidesDirPath);

    // Check for PDF
    const pdfName = viewerFile.replace("-viewer.html", "-deck.pdf");
    const hasPdf = entries.includes(pdfName);

    mod.lessons.push({
      lessonId: lesInfo.lessonId,
      title: lesInfo.title,
      viewerHtml: viewerFile,
      slidesDir: slidesDirName,
      totalSlides,
      hasPdf,
    });
  }

  // Sort modules by number
  const modules = Array.from(moduleMap.values()).sort((a, b) => {
    const aNum = parseInt(a.moduleId.split("-")[1]);
    const bNum = parseInt(b.moduleId.split("-")[1]);
    return aNum - bNum;
  });

  // Sort lessons by lesson ID
  for (const mod of modules) {
    mod.lessons.sort((a, b) => a.lessonId.localeCompare(b.lessonId));
  }

  // Also check for top-level viewer.html (e.g. networking-strategies)
  const topLevelViewers = entries.filter(f => f === "viewer.html");
  for (const vf of topLevelViewers) {
    const topSlidesDir = path.join(OUT_DIR, "slides");
    const totalSlides = countSlides(topSlidesDir);
    if (totalSlides > 0) {
      // Add to a special module or as a standalone
      modules.push({
        moduleId: "supplemental",
        title: "Supplemental Materials",
        lessons: [{
          lessonId: "supplemental-01",
          title: "Networking Strategies",
          viewerHtml: "viewer.html",
          slidesDir: "slides",
          totalSlides,
          hasPdf: entries.includes("networking-strategies-deck.pdf"),
        }],
      });
    }
  }

  console.log(JSON.stringify(modules, null, 2));
  console.error(`\nTotal: ${modules.length} modules, ${modules.reduce((s, m) => s + m.lessons.length, 0)} lessons`);
}

main();
