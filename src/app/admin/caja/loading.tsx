import { TablePageSkeleton } from "@/components/ui/PageSkeleton";

export default function CajaLoading() {
  return <TablePageSkeleton hasKpis kpiCount={4} filterCount={1} />;
}
