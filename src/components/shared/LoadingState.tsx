import { Loader2 } from 'lucide-react';

export function LoadingSpinner({ label = 'Loading...' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center py-20">
      <Loader2 className="h-6 w-6 animate-spin text-primary mr-3" />
      <span className="text-sm text-muted-foreground font-mono">{label}</span>
    </div>
  );
}

export function ErrorDisplay({ message }: { message: string }) {
  return (
    <div className="flex items-center justify-center py-20">
      <div className="text-center">
        <p className="text-sm text-destructive font-mono mb-2">Error loading data</p>
        <p className="text-xs text-muted-foreground">{message}</p>
      </div>
    </div>
  );
}
