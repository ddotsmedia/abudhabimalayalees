import { Card, CardContent, CardHeader, CardDescription } from '@/components/ui/card';

// Registration Phase 8.2 — `CardTitle` (src/components/ui/card.tsx)
// renders a plain, non-semantic `<div>`; every page that reaches the
// registration flow through this card (login/register/verify-email/
// verify-phone/2fa) had literally no heading element anywhere, which
// breaks the primary way screen-reader users navigate to page content.
// Fixed here rather than in the shared `Card` primitive itself — that
// primitive is used all over this app for non-heading purposes (admin
// panels, listing cards, etc.), and changing its semantics globally is
// well beyond this task's scope.
export function AuthCard({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <Card className="w-full max-w-sm rounded-lg shadow-sm ring-border">
      <CardHeader>
        <h1 className="font-heading text-xl leading-snug font-medium text-foreground">{title}</h1>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">{children}</CardContent>
    </Card>
  );
}
