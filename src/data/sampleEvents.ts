import { CampusEvent, EventCategory } from '../types/event';

export const HERO_IMAGE_PATH = '/src/assets/images/hero_african_american_campus_1796906093945.jpg';

export const CATEGORY_IMAGES: Record<EventCategory, string> = {
  Sports: '/src/assets/images/sports_african_american_students_1796906094581.jpg',
  Clubs: '/src/assets/images/clubs_african_american_students_1796906092303.jpg',
  Competitions: '/src/assets/images/competitions_african_american_students_1796906092579.jpg',
  Arts: '/src/assets/images/arts_african_american_students_1796906094433.jpg',
  Academic: '/src/assets/images/academic_african_american_students_1796906094778.jpg',
};

export const CATEGORY_ACCENTS: Record<EventCategory, { text: string; bg: string; border: string }> = {
  Sports: {
    text: 'text-sky-700',
    bg: 'bg-sky-50',
    border: 'border-sky-200',
  },
  Clubs: {
    text: 'text-amber-700',
    bg: 'bg-amber-50',
    border: 'border-amber-200',
  },
  Competitions: {
    text: 'text-cyan-700',
    bg: 'bg-cyan-50',
    border: 'border-cyan-200',
  },
  Arts: {
    text: 'text-rose-700',
    bg: 'bg-rose-50',
    border: 'border-rose-200',
  },
  Academic: {
    text: 'text-teal-700',
    bg: 'bg-teal-50',
    border: 'border-teal-200',
  },
};

export const SAMPLE_EVENTS: CampusEvent[] = [
  {
    id: 'varsity-basketball-opener',
    title: 'Varsity Basketball Home Opener',
    date: 'Fri, Dec 18, 2026',
    timeLabel: '6:30 PM',
    sortDate: '2026-12-18',
    location: 'Main Gymnasium',
    category: 'Sports',
    shortDescription:
      'Cheer on the Oakridge Wildcats as they tip off the winter home season against Westlake Prep with a pep band halftime show.',
    fullDescription:
      'Pack the student section in sky blue and gold for our first home varsity matchup of the winter season. Doors open at 5:45 PM with fresh concessions in the lobby, a pre-game varsity spotlight, and a live performance by the Oakridge Pep Band at halftime. Free admission with your student ID.',
    organizer: 'Oakridge Athletics',
    imageKey: 'Sports',
    rsvpCount: 42,
    capacity: 120,
    visibility: 'public',
    createdBy: 'system-seed',
    isSampleFallback: true,
  },
  {
    id: 'robotics-winter-build',
    title: 'Robotics Club Winter Build Night',
    date: 'Mon, Dec 21, 2026',
    timeLabel: '3:30 PM',
    sortDate: '2026-12-21',
    location: 'STEM Lab 204',
    category: 'Clubs',
    shortDescription:
      'Join the FRC Robotics squad for drivetrain prototyping, CAD testing, and autonomous sensor tuning. Beginners always welcome.',
    fullDescription:
      'Get hands-on experience designing and wiring our competition robot ahead of January qualifiers. Sub-teams for mechanical fabrication, Java/Python programming, and electrical assembly will run short starter stations for new members alongside open build time.',
    organizer: 'Oakridge Robotics Team 418',
    imageKey: 'Clubs',
    rsvpCount: 19,
    capacity: 25,
    visibility: 'public',
    createdBy: 'system-seed',
    isSampleFallback: true,
  },
  {
    id: 'regional-math-logic-bowl',
    title: 'Regional Math & Logic Bowl',
    date: 'Sat, Jan 9, 2027',
    timeLabel: '9:00 AM',
    sortDate: '2027-01-09',
    location: 'Library Commons',
    category: 'Competitions',
    shortDescription:
      'Four-person student teams compete across rapid calculation sprints, logic puzzles, and collaborative proof rounds.',
    fullDescription:
      'Oakridge High hosts six visiting schools for a morning of fast-paced problem solving. Competitors participate in both individual sprint rounds and team relay challenges, followed by lunch and trophy presentations in the Commons. Sign up individually or as a squad of four.',
    organizer: 'Mathematics Honor Society',
    imageKey: 'Competitions',
    rsvpCount: 27,
    capacity: 32,
    visibility: 'public',
    createdBy: 'system-seed',
    isSampleFallback: true,
  },
  {
    id: 'winter-jazz-acoustic-showcase',
    title: 'Winter Jazz & Acoustic Showcase',
    date: 'Thu, Jan 14, 2027',
    timeLabel: '7:00 PM',
    sortDate: '2027-01-14',
    location: 'Oakridge Auditorium',
    category: 'Arts',
    shortDescription:
      'An evening concert featuring the Studio Jazz Ensemble, student acoustic duos, and original songwriting sets.',
    fullDescription:
      'Warm up a January evening with live brass, upright bass, and acoustic guitar sets performed by Oakridge student musicians. Light refreshments will be hosted by the Music Boosters in the atrium starting at 6:30 PM. Family and friends are invited.',
    organizer: 'Performing Arts Department',
    imageKey: 'Arts',
    rsvpCount: 35,
    capacity: 80,
    visibility: 'public',
    createdBy: 'system-seed',
    isSampleFallback: true,
  },
  {
    id: 'ap-science-research-symposium',
    title: 'AP Science Research Symposium',
    date: 'Tue, Jan 19, 2027',
    timeLabel: '2:00 PM',
    sortDate: '2027-01-19',
    location: 'Innovation Hall',
    category: 'Academic',
    shortDescription:
      'Senior and junior researchers present lab findings in bio-materials, renewable microgrids, and water filtration.',
    fullDescription:
      'Explore more than 25 student-led research posters and live benchtop demonstrations from AP Biology, Chemistry, and Environmental Science classes. Visitors can vote for the People’s Choice Innovation Award and chat with student presenters about joining next semester’s lab cohort.',
    organizer: 'Science & Research Council',
    imageKey: 'Academic',
    rsvpCount: 24,
    capacity: 40,
    visibility: 'public',
    createdBy: 'system-seed',
    isSampleFallback: true,
  },
  {
    id: 'spring-track-field-tryouts',
    title: 'Spring Track & Field Informational Tryouts',
    date: 'Mon, Jan 25, 2027',
    timeLabel: '3:45 PM',
    sortDate: '2027-01-25',
    location: 'Memorial Stadium Track',
    category: 'Sports',
    shortDescription:
      'Open warmups, sprint timing, and coach Q&A for sprinters, distance runners, jumpers, and throwers of all grades.',
    fullDescription:
      'Interested in running, jumping, or throwing this spring? Meet Coach Morales and varsity captains at the north bleachers for a 45-minute conditioning intro, gear checklist, and event tryout schedule. Bring running shoes and water.',
    organizer: 'Track & Field Coaching Staff',
    imageKey: 'Sports',
    rsvpCount: 31,
    capacity: 50,
    visibility: 'public',
    createdBy: 'system-seed',
    isSampleFallback: true,
  },
  {
    id: 'debate-model-un-invitational',
    title: 'Debate & Model UN Invitational',
    date: 'Sat, Jan 30, 2027',
    timeLabel: '8:30 AM',
    sortDate: '2027-01-30',
    location: 'Lecture Wing & Room 110',
    category: 'Competitions',
    shortDescription:
      'Full-day parliamentary debate rounds and Model UN climate policy committee sessions open to observers and delegates.',
    fullDescription:
      'Delegates will tackle global clean-energy treaties and urban transit resolutions across three committee sessions. Novice students may join the morning observer workshop to learn resolution drafting and parliamentary procedure before afternoon finals.',
    organizer: 'Oakridge Debate & MUN',
    imageKey: 'Competitions',
    rsvpCount: 22,
    capacity: 26,
    visibility: 'public',
    createdBy: 'system-seed',
    isSampleFallback: true,
  },
  {
    id: 'ceramics-printmaking-studio',
    title: 'Ceramics & Printmaking Open Studio',
    date: 'Wed, Feb 3, 2027',
    timeLabel: '3:15 PM',
    sortDate: '2027-02-03',
    location: 'Fine Arts Wing B',
    category: 'Arts',
    shortDescription:
      'Drop-in afternoon session to try wheel throwing, glaze testing, and linocut campus poster printing with Art Club mentors.',
    fullDescription:
      'Unwind after classes in our sunlit ceramics studio. All clay, underglazes, and block-printing inks are provided free of charge by the Student Arts Guild. Finished pieces will be kiln-fired and ready for pickup the following Wednesday.',
    organizer: 'Oakridge Art & Ceramics Club',
    imageKey: 'Arts',
    rsvpCount: 28,
    capacity: 30,
    visibility: 'public',
    createdBy: 'system-seed',
    isSampleFallback: true,
  },
];

export const DEFAULT_CAPACITIES_BY_ID: Record<string, number> = Object.fromEntries(
  SAMPLE_EVENTS.map((event) => [event.id, event.capacity]),
);
