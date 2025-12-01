import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';

interface ModuleCardProps {
  title: string;
  description: string;
  icon: string;
  href: string;
  color: string;
}

export function ModuleCard({ title, description, icon, href, color }: ModuleCardProps) {
  return (
    <Link href={href}>
      <Card className="glass-effect p-6 border-border/50 hover:border-border/80 cursor-pointer transition-all duration-300 hover:shadow-lg hover:shadow-primary/20 group">
        <div className="text-4xl mb-4 transform group-hover:scale-110 transition-transform duration-300">
          {icon}
        </div>
        <h3 className="text-lg font-semibold text-foreground mb-2 group-hover:text-primary transition-colors">
          {title}
        </h3>
        <p className="text-sm text-muted-foreground mb-4">
          {description}
        </p>
        <div className={`h-1 bg-gradient-to-r ${color} rounded-full transform scale-x-0 group-hover:scale-x-100 transition-transform duration-300 origin-left`} />
      </Card>
    </Link>
  );
}
