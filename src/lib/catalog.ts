import { getCollection } from 'astro:content';
import metadata from '../data/chapters.json';
import { minutes, number } from './course.mjs';

export async function catalog() {
  const entries = await getCollection('lessons');
  const lessons = entries.sort((a,b) =>
    a.data.chapter - b.data.chapter || a.data.order - b.data.order
  ).map(entry => ({
    ...entry,
    href: '/bai/' + entry.id + '/',
    minutes: minutes(entry.body ?? ''),
    index: number(entry.data.chapter) + '.' + number(entry.data.order),
  }));
  const chapters = metadata.map(chapter => ({
    ...chapter,
    href: '/#chuong-' + chapter.id,
    lessons: lessons.filter(lesson => lesson.data.chapter === chapter.id),
  }));
  return { lessons, chapters };
}
export type Lesson = Awaited<ReturnType<typeof catalog>>['lessons'][number];
