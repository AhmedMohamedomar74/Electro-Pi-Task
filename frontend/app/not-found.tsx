import Link from "next/link";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";

export default function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-6">
      <EmptyState
        icon="alertTriangle"
        title="Page not found"
        description="This page doesn't exist or may have moved."
        action={
          <Link href="/">
            <Button>Back to Task Board</Button>
          </Link>
        }
      />
    </div>
  );
}
