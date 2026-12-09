// Teaching order lives in content/course-plan.json; scripts/lib/plan.mjs derives courseSequence from it.
// This file keeps the header and Study tools configuration.
export const courseNavigation = {
  course: 'Course', base: '/COURSE-XXX/', brand: 'Course / Learning Lab',
  source: 'https://github.com/RHHanson-UMD/COURSE-XXX',
  primary: [
    {label: 'Topics', href: 'index.html#topics'},
    {label: 'Study guide', href: 'study-guide.html'},
    {label: 'Resources', href: 'resources.html'},
    {label: 'Search', href: 'search.html'},
  ],
  tools: [
    {label: 'Mixed review', href: 'review.html'},
    {label: 'Reference sheet', href: 'reference.html'},
    {label: 'Mastery checks', href: 'mastery.html'},
  ],
};
