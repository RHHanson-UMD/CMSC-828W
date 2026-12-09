// Teaching order lives in content/course-plan.json; scripts/lib/plan.mjs derives courseSequence from it.
// This file keeps the header and Study tools configuration.
export const courseNavigation = {
  course: 'CMSC 828W', base: '/CMSC-828W/', brand: 'CMSC 828W / Learning Lab',
  source: 'https://github.com/RHHanson-UMD/CMSC-828W',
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
