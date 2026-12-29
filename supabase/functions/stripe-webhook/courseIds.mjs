// Which courses a payment unlocks. One named course: that course. A plan (no
// course named): every active course that has at least one lesson, so a buyer
// is never enrolled in an empty course.
export async function resolveCourseIds(supabase, courseId) {
  if (courseId) return [courseId];
  const { data: courses, error } = await supabase
    .from('courses')
    .select('id, lessons(id)')
    .eq('is_active', true);
  if (error) console.error('❌ Failed to look up courses for a plan:', error);
  return (courses ?? []).filter((c) => c.lessons.length > 0).map((c) => c.id);
}
