import MarketplaceDashboard from "@/components/marketplace/MarketplaceDashboard";
import { MarketChartDisclosure } from "@/components/charts/TgpChart";

export const metadata = { title: "Marketplace — The Global Pixel" };

export default function MarketplacePage() {
  return <><MarketplaceDashboard /><div className="market-chart-section"><MarketChartDisclosure /></div></>;
}
