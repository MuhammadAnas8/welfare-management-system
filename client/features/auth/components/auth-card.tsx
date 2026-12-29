import Link from "next/link";

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface AuthCardProps {
  title: string;
  description: string;
  footer: { text: string; linkText: string; href: string };
  children: React.ReactNode;
}

export function AuthCard({ title, description, footer, children }: AuthCardProps) {
  return (
    <Card className="gap-6 pt-6">
      <CardHeader className="px-6 text-center">
        <CardTitle className="text-2xl font-bold">
          <h1>{title}</h1>
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="px-6">{children}</CardContent>
      <CardFooter className="justify-center gap-1 text-sm text-muted-foreground">
        {footer.text}
        <Link
          href={footer.href}
          className="font-semibold text-primary underline-offset-4 hover:underline"
        >
          {footer.linkText}
        </Link>
      </CardFooter>
    </Card>
  );
}
