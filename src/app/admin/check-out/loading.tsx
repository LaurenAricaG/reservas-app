import { TablePageSkeleton } from "@/components/ui/PageSkeleton";

export default function CheckOutLoading() {
  return <TablePageSkeleton hasKpis kpiCount={4} filterCount={2} hasActionButton={false} />;
}
