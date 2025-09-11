import { Button } from "@/components/ui/button";

interface PaginationControlsProps {
  currentPage: number;
  totalEmails: number;
  onNextPage: () => void;
  onPrevPage: () => void;
}

const PAGE_SIZE = 10;

export function PaginationControls({ currentPage, totalEmails, onNextPage, onPrevPage }: PaginationControlsProps) {
  if (totalEmails <= PAGE_SIZE) {
    return null;
  }

  const canGoNext = currentPage * PAGE_SIZE < totalEmails;
  const canGoPrev = currentPage > 1;

  const startItem = (currentPage - 1) * PAGE_SIZE + 1;
  const endItem = Math.min(currentPage * PAGE_SIZE, totalEmails);

  return (
    <div className="flex items-center justify-between p-2 border-t">
      <span className="text-sm text-muted-foreground">
        {startItem}-{endItem} of {totalEmails}
      </span>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" onClick={onPrevPage} disabled={!canGoPrev}>
          Previous
        </Button>
        <Button variant="outline" size="sm" onClick={onNextPage} disabled={!canGoNext}>
          Next
        </Button>
      </div>
    </div>
  );
}