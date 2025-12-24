import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle, Calendar, ListTodo } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/context/AuthContext';

const features = [
  {
    icon: ListTodo,
    title: 'Track Everything',
    description: 'Add assignments with titles, subjects, and due dates in seconds.',
  },
  {
    icon: Calendar,
    title: 'Never Miss a Deadline',
    description: 'Smart due date labels show what needs attention first.',
  },
  {
    icon: CheckCircle,
    title: 'Stay Organized',
    description: 'Mark tasks complete and filter between pending and done.',
  },
];

export default function Home() {
  const { user } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-background">
      {/* Hero Section */}
      <section className="container py-16 md:py-24">
        <div className="mx-auto max-w-2xl text-center animate-fade-in">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full bg-accent px-4 py-1.5 text-sm font-medium text-accent-foreground">
            <span className="h-1.5 w-1.5 rounded-full bg-primary" />
            Built for students and teachers
          </div>
          
          <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl md:text-6xl">
            Stop losing track of{' '}
            <span className="text-primary">assignments</span>
          </h1>
          
          <p className="mt-6 text-lg text-muted-foreground leading-relaxed">
            A simple, beautiful way to manage and track all your homework and deadlines in one place. 
            Teachers can assign work, students can stay organized. No more missed due dates or forgotten tasks.
          </p>
          
          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
            {user ? (
              <Button 
                asChild 
                size="lg" 
                className="gap-2 px-8"
                onClick={() => navigate(user.role === 'teacher' ? '/teacher-dashboard' : '/student-dashboard')}
              >
                <button>
                  Go to Dashboard
                  <ArrowRight className="h-4 w-4" />
                </button>
              </Button>
            ) : (
              <>
                <Button asChild size="lg" className="gap-2 px-8">
                  <Link to="/login">
                    Get Started
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <p className="text-sm text-muted-foreground">
                  Sign up as teacher or student
                </p>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="container pb-16 md:pb-24">
        <div className="grid gap-6 md:grid-cols-3">
          {features.map((feature, index) => (
            <div
              key={feature.title}
              className="group relative rounded-xl border bg-card p-6 shadow-card transition-all duration-300 hover:shadow-card-hover animate-slide-up"
              style={{ animationDelay: `${index * 100}ms` }}
            >
              <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-lg bg-accent text-accent-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                <feature.icon className="h-6 w-6" />
              </div>
              <h3 className="mb-2 text-lg font-semibold text-foreground">
                {feature.title}
              </h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Simple CTA */}
      <section className="border-t bg-muted/50">
        <div className="container py-12 text-center">
          {user ? (
            <p className="text-muted-foreground">
              Logged in as <span className="font-medium">{user.name}</span>
            </p>
          ) : (
            <p className="text-muted-foreground">
              Ready to get organized?{' '}
              <Link 
                to="/login" 
                className="font-medium text-primary hover:underline underline-offset-4"
              >
                Sign in now →
              </Link>
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
