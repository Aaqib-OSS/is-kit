import { Card, CardHeader } from '@/components/ui/card';
import { Heading } from '@/components/ui/heading';
import type { EcosystemProject } from '@/constants/ecosystem';

export function ProjectCard({ project }: { project: EcosystemProject }) {
  return (
    <Card className='h-full'>
      <CardHeader className='gap-3'>
        <Heading variant='h3' className='text-lg'>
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
        <p className='text-sm text-muted-foreground'>
          By{' '}
          <a
            className='underline'
            href={project.authorUrl}
            target='_blank'
            rel='noreferrer'
          >
            {project.author}
          </a>
          {project.status && <> · {project.status}</>}
        </p>
        <p>{project.description}</p>
        <p className='text-sm text-muted-foreground'>
          An independent community project, not an official is-kit product.
        </p>
        {project.notice && (
          <p className='text-sm text-muted-foreground'>{project.notice}</p>
        )}
        <div className='flex flex-wrap gap-x-5 gap-y-2 text-sm'>
          <a
            className='text-primary underline'
            href={project.url}
            target='_blank'
            rel='noreferrer'
          >
            Visit project
          </a>
          <a
            className='text-primary underline'
            href={project.sourceUrl}
            target='_blank'
            rel='noreferrer'
          >
            Source repository
          </a>
        </div>
      </CardHeader>
    </Card>
  );
}
