import {prisma} from '@/lib/db';
import {Dashboard} from '@/components/dashboard';
import {listCredentialSummaries} from '@/lib/credentials';

export default async function Home() {
  const [projects, credentials] = await Promise.all([
    prisma.project.findMany({
    orderBy: {createdAt: 'desc'},
    include: {
      scenes: {orderBy: {order: 'asc'}},
      assets: {orderBy: {createdAt: 'desc'}},
      renderJobs: {
        orderBy: {createdAt: 'desc'},
        include: {chunks: {orderBy: {index: 'asc'}}}
      }
    }
    }),
    listCredentialSummaries()
  ]);

  return <Dashboard initialProjects={projects} initialCredentials={credentials} />;
}
