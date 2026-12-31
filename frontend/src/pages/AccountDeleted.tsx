import { Link } from 'react-router-dom';

export default function AccountDeleted() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center gap-5 bg-hfz-space-black px-4 text-center">
      <h1 className="font-display text-3xl font-extrabold text-hfz-text-primary">Your account is deleted</h1>
      <p className="max-w-md text-lg text-hfz-text-secondary">
        Thanks for trying the course. The lessons are still free to read, and you can make a new account any time.
      </p>
      <Link to="/" className="inline-flex min-h-11 items-center font-semibold text-hfz-cyan">Go to the home page</Link>
    </div>
  );
}
