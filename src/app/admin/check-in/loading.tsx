import { TablePageSkeleton } from "@/components/ui/PageSkeleton";

export default function CheckInLoading() {
  return <TablePageSkeleton hasKpis kpiCount={4} filterCount={2} />;
}
