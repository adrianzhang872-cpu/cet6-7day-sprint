import day1 from './day1.json';
import day2 from './day2.json';
import day3 from './day3.json';
import day4 from './day4.json';
import day5 from './day5.json';
import day6 from './day6.json';
import day7 from './day7.json';

export const DAYS = [
  {
    day: 1,
    title: '变化、趋势与影响',
    subtitle: 'Change, Trend & Impact',
    words: day1,
  },
  {
    day: 2,
    title: '态度、观点与逻辑',
    subtitle: 'Attitude, Viewpoint & Logic',
    words: day2,
  },
  {
    day: 3,
    title: '程度、属性与特征',
    subtitle: 'Degree, Attribute & Trait',
    words: day3,
  },
  {
    day: 4,
    title: '措施、行为与解决',
    subtitle: 'Measure, Action & Solution',
    words: day4,
  },
  {
    day: 5,
    title: '社会、经济与职场',
    subtitle: 'Society, Economy & Career',
    words: day5,
  },
  {
    day: 6,
    title: '科技、科研与环境',
    subtitle: 'Tech, Research & Ecology',
    words: day6,
  },
  {
    day: 7,
    title: '心理、健康、教育与短语',
    subtitle: 'Mind, Health, Edu & Phrases',
    words: day7,
  },
];

export const ALL_WORDS = DAYS.flatMap((d) =>
  d.words.map((w) => ({ ...w, day: d.day }))
);

export const WORD_BY_ID = Object.fromEntries(ALL_WORDS.map((w) => [w.id, w]));

export function getWordsForDay(dayNum) {
  const found = DAYS.find((d) => d.day === Number(dayNum));
  return found ? found.words.map((w) => ({ ...w, day: found.day })) : [];
}
