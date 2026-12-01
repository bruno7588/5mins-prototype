/** 5Mins Content Hub browse data, mirroring the production 5Mins Courses page. */
import thumb1 from '@/assets/programs/course-thumbs/course-thumb-2.jpg'
import thumb2 from '@/assets/programs/course-thumbs/course-thumb-4.jpg'
import thumb3 from '@/assets/programs/course-thumbs/course-thumb-6.jpg'
import thumb4 from '@/assets/programs/course-thumbs/course-thumb-8.jpg'
import softImage from '@/assets/content-hub/skill-soft.png'
import softBlur from '@/assets/content-hub/skill-soft-bg.png'
import lifeImage from '@/assets/content-hub/skill-life.png'
import lifeBlur from '@/assets/content-hub/skill-life-bg.png'
import toolsImage from '@/assets/content-hub/skill-tools.png'
import toolsBlur from '@/assets/content-hub/skill-tools-bg.png'

export const HUB_CATEGORIES = [
  { id: 'compliance', name: 'Compliance', courseCount: 296, lessonCount: 1480, image: thumb1 },
  { id: 'ai-academy', name: 'AI Academy', courseCount: 43, lessonCount: 215, image: thumb2 },
  { id: 'leadership', name: 'Leadership & Management Training', courseCount: 39, lessonCount: 234, image: thumb3 },
  { id: 'hospitality', name: 'Hospitality', courseCount: 11, lessonCount: 62, image: thumb4 },
]

export type FunctionIconKey =
  | 'leadership' | 'compliance' | 'contact-centre' | 'creative' | 'customer-service' | 'customer-success'
  | 'dynamic' | 'engineering' | 'finance' | 'general-admin' | 'it-security' | 'logistics' | 'marketing'
  | 'operations' | 'partnerships' | 'people' | 'product' | 'revops' | 'sales'

export const HUB_FUNCTIONS: { id: FunctionIconKey; name: string; courseCount: number }[] = [
  { id: 'leadership', name: 'Leadership', courseCount: 53 },
  { id: 'compliance', name: 'Compliance', courseCount: 294 },
  { id: 'contact-centre', name: 'Contact Centre', courseCount: 15 },
  { id: 'creative', name: 'Creative', courseCount: 7 },
  { id: 'customer-service', name: 'Customer Service', courseCount: 16 },
  { id: 'customer-success', name: 'Customer Success', courseCount: 19 },
  { id: 'dynamic', name: 'Dynamic', courseCount: 41 },
  { id: 'engineering', name: 'Engineering', courseCount: 6 },
  { id: 'finance', name: 'Finance', courseCount: 13 },
  { id: 'general-admin', name: 'General Admin', courseCount: 3 },
  { id: 'it-security', name: 'IT, Networking & Security', courseCount: 5 },
  { id: 'logistics', name: 'Logistics and Supply Chain', courseCount: 3 },
  { id: 'marketing', name: 'Marketing', courseCount: 44 },
  { id: 'operations', name: 'Operations & Strategy', courseCount: 17 },
  { id: 'partnerships', name: 'Partnerships', courseCount: 8 },
  { id: 'people', name: 'People', courseCount: 33 },
  { id: 'product', name: 'Product', courseCount: 38 },
  { id: 'revops', name: 'RevOps', courseCount: 4 },
  { id: 'sales', name: 'Sales', courseCount: 39 },
]

export const HUB_SKILL_TYPES = [
  {
    id: 'soft',
    name: 'Soft skills',
    courseCount: 33,
    image: softImage,
    blurImage: softBlur,
    hint: 'Upskill on key skills such as Communication, Stakeholder Management, and Teamwork & Collaboration',
  },
  {
    id: 'life',
    name: 'Life skills',
    courseCount: 29,
    image: lifeImage,
    blurImage: lifeBlur,
    hint: 'Get more out of 5Mins by learning on skills such as Managing Money, Parenting, and Growth Mindset',
  },
  {
    id: 'tools',
    name: 'Tools',
    courseCount: 24,
    image: toolsImage,
    blurImage: toolsBlur,
    hint: 'Power up your team with skills such as Excel, PowerPoint, Notion, and Slack',
  },
]
