import HomeLayout from '@/Layout/HomeLayout';

// Same placeholder the Vite client rendered at /about.
export default function Page() {
  return (
    <HomeLayout>
      <h2 className="text-2xl text-blue-400">About Page</h2>
    </HomeLayout>
  );
}
