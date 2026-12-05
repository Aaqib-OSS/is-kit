import { Heading } from '@/components/ui/heading';
import { ECOSYSTEM_PROJECTS } from '@/constants/ecosystem';
import type { EcosystemCopy } from '@/lib/dictionaries';

export function EcosystemSection({ copy }: { copy: EcosystemCopy }) {
  return (
    <section
      id='ecosystem'
      aria-labelledby='ecosystem-title'
      className='mb-16 scroll-mt-20'
    >
      <Heading id='ecosystem-title' variant='h2' className='mb-6'>
        {copy.title}
      </Heading>
      <p className='mb-6 text-muted-foreground'>{copy.description}</p>
      <div className='grid gap-6 md:grid-cols-2'>
        {ECOSYSTEM_PROJECTS.map((project) => {
          const text = copy.projects[project.id];
          return (
            <article
              key={project.id}
              className='rounded-lg border border-border p-6'
            >
              <Heading variant='h3' className='mb-2'>
                <a
                  href={project.url}
                  target='_blank'
                  rel='noreferrer'
                  className='group inline-block rounded-sm focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background'
                >
                  {project.name}
                  <span className='block h-px w-0 bg-primary transition-[width] duration-500 group-hover:w-full' />
                </a>
              </Heading>
              <p className='mb-3 text-sm text-muted-foreground'>
                {copy.by}{' '}
                <a
                  className='underline'
                  href={project.authorUrl}
                  target='_blank'
                  rel='noreferrer'
                >
                  {project.author}
                </a>
                {text.status && <> · {text.status}</>}
              </p>
              <p className='mb-3'>{text.description}</p>
              <p className='mb-2 text-sm text-muted-foreground'>
                {text.notice}
              </p>
              {text.caution && (
                <p className='mb-4 text-sm text-muted-foreground'>
                  {text.caution}
                </p>
              )}
              <div className='flex flex-wrap gap-x-5 gap-y-2'>
                <a
                  className='text-primary underline'
                  href={project.url}
                  target='_blank'
                  rel='noreferrer'
                >
                  {copy.liveLink}
                </a>
                <a
                  className='text-primary underline'
                  href={project.sourceUrl}
                  target='_blank'
                  rel='noreferrer'
                >
                  {copy.sourceLink}
                </a>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
