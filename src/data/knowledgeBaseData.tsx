import {
  Heart,
  Baby,
  Stethoscope,
  Activity,
  Info,
  BookOpen,
  List,
} from 'lucide-react'

export const KNOWLEDGE_TOPICS = [
  {
    id: 'pregnancy',
    title: 'Pregnancy',
    icon: <Heart className="w-7 h-7" />,
    content:
      'Follow pregnancy trimester by trimester, from early changes to prenatal visits and nutrition.',
  },
  {
    id: 'before-you-get-pregnant',
    title: 'Before you get pregnant',
    icon: <Baby className="w-7 h-7" />,
    content:
      'Plan a preconception visit and learn how ovulation, folic acid and everyday habits can affect pregnancy.',
  },
  {
    id: 'youre-pregnant-now-what',
    title: "You're pregnant: Now what?",
    icon: <Stethoscope className="w-7 h-7" />,
    content:
      'Learn what to expect in the first weeks, when to book a visit and how to manage common symptoms.',
  },
  {
    id: 'getting-ready-for-baby',
    title: 'Getting ready for baby',
    icon: <Baby className="w-7 h-7" />,
    content:
      'Prepare for birth with a plan for your care, support at home and the first days with your baby.',
  },
  {
    id: 'childbirth-and-beyond',
    title: 'Childbirth and beyond',
    icon: <Activity className="w-7 h-7" />,
    content:
      'Explore the stages of labor, pain relief options and recovery after delivery.',
  },
  {
    id: 'features-and-fact-sheets',
    title: 'Features and fact sheets',
    icon: <Info className="w-7 h-7" />,
    content:
      'Find information on irregular periods, PCOS, endometriosis and other health conditions.',
  },
  {
    id: 'ovulation-calculator',
    title: 'Ovulation calculator',
    icon: <BookOpen className="w-7 h-7" />,
    content:
      'See how cycle length and the date of your last period are used to estimate the fertile window.',
  },
  {
    id: 'view-a-z-health-topics',
    title: 'View A-Z health topics',
    icon: <List className="w-7 h-7" />,
    content: 'Browse reproductive health topics and look up unfamiliar terms.',
  },
]
