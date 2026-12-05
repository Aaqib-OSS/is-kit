import { ProjectCard } from '@/components/ecosystem/project-card';
import { Heading } from '@/components/ui/heading';
import { Paragraph } from '@/components/ui/paragraph';
import { Stack } from '@/components/ui/stack';
import { ECOSYSTEM_PROJECTS } from '@/constants/ecosystem';
import { createRouteMetadata } from '@/lib/route-metadata';

const description =
  'Discover tools and projects built around is-kit by our community.';

export const metadata = createRouteMetadata({
  path: '/ecosystem',
  title: 'Ecosystem | is-kit',
  description
});

export default function EcosystemPage() {
  return (
    <Stack variant='main' className='container mx-auto px-4 py-10' gap='xl'>
      <Stack variant='section' gap='xs'>
        <Heading variant='h1'>Ecosystem</Heading>
        <Paragraph className='max-w-3xl text-muted-foreground'>
          {description}
        </Paragraph>
      </Stack>
      <section aria-labelledby='community-projects-title'>
        <Heading id='community-projects-title' variant='h2' className='mb-6'>
          Community Projects
        </Heading>
        <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3'>
          {ECOSYSTEM_PROJECTS.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>
      </section>
    </Stack>
  );
}
