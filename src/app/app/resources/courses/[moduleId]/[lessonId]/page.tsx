// ============================================================
// Course Lesson Viewer Page
// /app/resources/courses/[moduleId]/[lessonId]
// Renders the slide viewer for a specific lesson within the app shell.
// Auth-gated via the CourseViewer component (client-side token check).
// ============================================================

import { Suspense } from "react";
import CourseViewer from "@/components/CourseViewer";

interface PageParams {
  moduleId: string;
  lessonId: string;
}

function ViewerFallback() {
  return (
    <div className="flex items-center justify-center h-[60vh]">
      <div className="w-9 h-9 border-[3px] border-muted border-t-primary rounded-full animate-spin" />
    </div>
  );
}

async function ViewerContent({ moduleId, lessonId }: PageParams) {
  return <CourseViewer moduleId={moduleId} lessonId={lessonId} />;
}

export default async function CourseLessonPage({
  params,
}: {
  params: Promise<PageParams>;
}) {
  const { moduleId, lessonId } = await params;

  return (
    <div className="space-y-2">
      <Suspense fallback={<ViewerFallback />}>
        <ViewerContent moduleId={moduleId} lessonId={lessonId} />
      </Suspense>
    </div>
  );
}
