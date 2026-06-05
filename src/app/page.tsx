import {prisma} from '@/lib/db';
import {Dashboard} from '@/components/dashboard';

export default async function Home() {
  const projects = await prisma.project.findMany({
    orderBy: {createdAt: 'desc'},
    include: {
      scenes: {orderBy: {order: 'asc'}},
      assets: {orderBy: {createdAt: 'desc'}},
      renderJobs: {
        orderBy: {createdAt: 'desc'},
        include: {chunks: {orderBy: {index: 'asc'}}}
      }
    }
  });

  return <Dashboard initialProjects={projects} />;
}
