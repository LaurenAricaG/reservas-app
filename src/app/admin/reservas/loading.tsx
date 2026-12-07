import { TablePageSkeleton } from "@/components/ui/PageSkeleton";

export default function ReservasLoading() {
  return <TablePageSkeleton hasKpis kpiCount={4} filterCount={3} />;
}
