import { CategoryType } from '../types/catalog';

export interface CategoryTheme {
  accentBar: string;
  badgeBg: string;
  labelText: string;
  hoverTitle: string;
  activeBtn: string;
  primaryBtn: string;
  stepperBox: string;
  stepperHover: string;
}

const THEMES: Record<CategoryType, CategoryTheme> = {
  'Google Workspace': {
    accentBar: 'bg-emerald-500',
    badgeBg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    labelText: 'text-emerald-700',
    hoverTitle: 'group-hover:text-emerald-700',
    activeBtn: 'border-emerald-600 bg-emerald-50 text-emerald-900',
    primaryBtn:
      'border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-700 hover:border-emerald-700',
    stepperBox: 'border-emerald-600 bg-emerald-50 text-emerald-950',
    stepperHover: 'hover:bg-emerald-100',
  },
  'Microsoft 365': {
    accentBar: 'bg-blue-600',
    badgeBg: 'bg-blue-50 text-blue-700 border-blue-200',
    labelText: 'text-blue-700',
    hoverTitle: 'group-hover:text-blue-700',
    activeBtn: 'border-blue-600 bg-blue-50 text-blue-900',
    primaryBtn:
      'border-blue-600 bg-blue-600 text-white hover:bg-blue-700 hover:border-blue-700',
    stepperBox: 'border-blue-600 bg-blue-50 text-blue-950',
    stepperHover: 'hover:bg-blue-100',
  },
  'Security & Backup': {
    accentBar: 'bg-red-600',
    badgeBg: 'bg-red-50 text-red-700 border-red-200',
    labelText: 'text-red-700',
    hoverTitle: 'group-hover:text-red-700',
    activeBtn: 'border-red-600 bg-red-50 text-red-900',
    primaryBtn:
      'border-red-600 bg-red-600 text-white hover:bg-red-700 hover:border-red-700',
    stepperBox: 'border-red-600 bg-red-50 text-red-950',
    stepperHover: 'hover:bg-red-100',
  },
  'Azure & Virtual Desktop': {
    accentBar: 'bg-sky-500',
    badgeBg: 'bg-sky-50 text-sky-700 border-sky-200',
    labelText: 'text-sky-700',
    hoverTitle: 'group-hover:text-sky-700',
    activeBtn: 'border-sky-600 bg-sky-50 text-sky-900',
    primaryBtn:
      'border-sky-600 bg-sky-600 text-white hover:bg-sky-700 hover:border-sky-700',
    stepperBox: 'border-sky-600 bg-sky-50 text-sky-950',
    stepperHover: 'hover:bg-sky-100',
  },
  'Dynamics 365': {
    accentBar: 'bg-indigo-600',
    badgeBg: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    labelText: 'text-indigo-700',
    hoverTitle: 'group-hover:text-indigo-700',
    activeBtn: 'border-indigo-600 bg-indigo-50 text-indigo-900',
    primaryBtn:
      'border-indigo-600 bg-indigo-600 text-white hover:bg-indigo-700 hover:border-indigo-700',
    stepperBox: 'border-indigo-600 bg-indigo-50 text-indigo-950',
    stepperHover: 'hover:bg-indigo-100',
  },
  'Power Platform': {
    accentBar: 'bg-violet-600',
    badgeBg: 'bg-violet-50 text-violet-700 border-violet-200',
    labelText: 'text-violet-700',
    hoverTitle: 'group-hover:text-violet-700',
    activeBtn: 'border-violet-600 bg-violet-50 text-violet-900',
    primaryBtn:
      'border-violet-600 bg-violet-600 text-white hover:bg-violet-700 hover:border-violet-700',
    stepperBox: 'border-violet-600 bg-violet-50 text-violet-950',
    stepperHover: 'hover:bg-violet-100',
  },
  'Windows, Server & Perpetual': {
    accentBar: 'bg-amber-500',
    badgeBg: 'bg-amber-50 text-amber-800 border-amber-200',
    labelText: 'text-amber-700',
    hoverTitle: 'group-hover:text-amber-700',
    activeBtn: 'border-amber-600 bg-amber-50 text-amber-900',
    primaryBtn:
      'border-amber-600 bg-amber-600 text-white hover:bg-amber-700 hover:border-amber-700',
    stepperBox: 'border-amber-600 bg-amber-50 text-amber-950',
    stepperHover: 'hover:bg-amber-100',
  },
  'Business Apps & Voice': {
    accentBar: 'bg-teal-600',
    badgeBg: 'bg-teal-50 text-teal-700 border-teal-200',
    labelText: 'text-teal-700',
    hoverTitle: 'group-hover:text-teal-700',
    activeBtn: 'border-teal-600 bg-teal-50 text-teal-900',
    primaryBtn:
      'border-teal-600 bg-teal-600 text-white hover:bg-teal-700 hover:border-teal-700',
    stepperBox: 'border-teal-600 bg-teal-50 text-teal-950',
    stepperHover: 'hover:bg-teal-100',
  },
};

export function getCategoryTheme(category: CategoryType): CategoryTheme {
  return THEMES[category] ?? THEMES['Microsoft 365'];
}
